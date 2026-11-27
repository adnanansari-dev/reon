import assert from "node:assert/strict";
import test from "node:test";
import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

// Real PostgreSQL only; setup: tests/sql/setup-gis-test.sql. No .env files read.
const connection = process.env.VETMATE_TEST_DATABASE_URL;
function sql(query) {
  return new Promise((resolve, reject) => {
    const env = { ...process.env, PGDATABASE: connection };
    for (const key of ["PGHOSTADDR", "PGSERVICE", "PGSERVICEFILE", "PGOPTIONS"]) delete env[key];
    const child = execFile("psql", ["-X", "-qAt", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=sqlstate"], {
      env, timeout: 20_000,
    }, (error, stdout, stderr) => {
      if (error) {
        // Never expose credentials, SQL contents or raw database errors.
        const failure = new Error("Local PostgreSQL verification failed; check test database setup.");
        failure.pgCode = stderr?.match(/(?:ERROR|FATAL):\s+([A-Z0-9]{5})\b/)?.[1];
        reject(failure);
      } else resolve(stdout.trim());
    });
    child.stdin.on("error", () => { /* execFile reports missing psql. */ });
    child.stdin.end(query);
  });
}
const token = () => randomBytes(32).toString("hex");
const migration = n => readFileSync(new URL(`../supabase/migrations/${n}`, import.meta.url), "utf8");
const rpc = (nonce = token(), csrf = token()) =>
  `select public.vetmate_issue_google_challenge('${nonce}','${csrf}','http://localhost:3000');`;
const legacy = (nonce = token(), csrf = token(), origin = "http://localhost:3000") =>
  `insert into public.vetmate_google_challenges (nonce_hash,csrf_hash,origin,expires_at)
   values ('${nonce}','${csrf}','${origin}',clock_timestamp()+interval '1 day'); select 0;`;
const service = query => sql("set role service_role;" + query);
const reset = () => sql(`delete from public.vetmate_google_challenges;
  update public.vetmate_google_issuance_budget set issued=0,window_started_at=clock_timestamp();`);
const count = () => sql("select count(*) from public.vetmate_google_challenges;");
const budget = () => sql("select issued from public.vetmate_google_issuance_budget;");
const consumerDefinition = () => sql("select md5(pg_get_functiondef('public.vetmate_consume_google_challenge(text,text,text)'::regprocedure));");
async function attempt(oldPath) {
  try { return await service(oldPath ? legacy() : rpc()) === "0" ? "issued" : "limited"; }
  catch (error) { if (oldPath && error.pgCode === "P4290") return "limited"; throw error; }
}
async function mixed(total) {
  const results = [];
  await Promise.all(Array.from({ length: 12 }, async (_, worker) => {
    for (let i = worker; i < total; i += 12) results.push(await attempt(i % 2 === 0));
  }));
  return results;
}
async function seed(amount) {
  // Test-owner-only fixture. Runtime roles cannot disable the insertion trigger.
  await sql(`begin;
    alter table public.vetmate_google_challenges disable trigger vetmate_google_challenge_issuance;
    insert into public.vetmate_google_challenges select md5(i::text)||md5(i::text),repeat('a',64),
      'http://localhost:3000',clock_timestamp()+interval '5 minutes' from generate_series(1,${amount}) i;
    alter table public.vetmate_google_challenges enable trigger vetmate_google_challenge_issuance;
    commit;`);
}

test("PostgreSQL GIS legacy/RPC compatibility, quotas and replay", {
  skip: !connection && "requires local PostgreSQL, psql and VETMATE_TEST_DATABASE_URL", timeout: 180_000,
}, async t => {
  const target = new URL(connection);
  assert.ok(["postgres:", "postgresql:"].includes(target.protocol));
  assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(target.hostname), "local database only");
  assert.equal(target.pathname, "/vetmate_day022_test", "dedicated disposable database only");
  assert.equal(target.search, "", "no libpq destination override parameters");
  assert.equal(target.hash, "");
  assert.equal(await sql(`select (select count(*) from pg_class where relnamespace='public'::regnamespace)
    + (select count(*) from pg_proc where pronamespace='public'::regnamespace);`), "0", "test database must be empty");
  t.after(async () => {
    await sql(`do $$ begin
      if to_regclass('public.vetmate_google_challenges') is not null then
        drop trigger if exists vetmate_google_challenge_issuance on public.vetmate_google_challenges;
      end if;
      end $$;
      drop function if exists public.vetmate_limit_google_challenge();
      drop function if exists public.vetmate_issue_google_challenge(text,text,text);
      drop function if exists public.vetmate_consume_google_challenge(text,text,text);
      drop table if exists public.vetmate_google_issuance_budget,public.vetmate_google_challenges;`);
  });
  await sql(migration("002_gis_challenges.sql"));
  const originalConsumer = await consumerDefinition();
  const migration003 = migration("003_gis_issuance_limits.sql");
  await t.test("migration rollback preserves legacy insertion and original consumption function", async () => {
    const body = migration003.replace(/^begin;\s*$/mi, "").replace(/^commit;\s*$/mi, "");
    await sql("begin;" + body + "set local role service_role;" + legacy() + "rollback;");
    assert.equal(await sql("select to_regclass('public.vetmate_google_issuance_budget') is null;"), "t");
    assert.equal(await count(), "0");
    assert.equal(await service(legacy()), "0");
    assert.equal(await consumerDefinition(), originalConsumer);
    await sql("delete from public.vetmate_google_challenges;");
  });
  const oldNonce = token(), oldCsrf = token();
  await service(legacy(oldNonce, oldCsrf));
  await sql(migration003);
  await t.test("unexpired pre-migration challenges and consumer remain valid", async () => {
    assert.equal(await service(`select public.vetmate_consume_google_challenge('${oldNonce}','${oldCsrf}','http://localhost:3000');`), "t");
    assert.equal(await consumerDefinition(), originalConsumer);
  });
  await t.test("browser permissions denied; legacy INSERT/DELETE retained; budget and trigger protected", async () => {
    for (const role of ["anon", "authenticated"]) {
      assert.equal(await sql(`select has_function_privilege('${role}','public.vetmate_issue_google_challenge(text,text,text)','execute')
        or has_function_privilege('${role}','public.vetmate_consume_google_challenge(text,text,text)','execute')
        or has_table_privilege('${role}','public.vetmate_google_challenges','insert');`), "f");
      await assert.rejects(sql(`set role ${role};` + legacy()), error => error.pgCode === "42501");
      await assert.rejects(sql(`set role ${role};` + rpc()), error => error.pgCode === "42501");
    }
    assert.equal(await sql(`select has_table_privilege('service_role','public.vetmate_google_challenges','insert')
      and has_table_privilege('service_role','public.vetmate_google_challenges','delete')
      and has_function_privilege('service_role','public.vetmate_issue_google_challenge(text,text,text)','execute');`), "t");
    assert.equal(await sql(`select has_table_privilege('service_role','public.vetmate_google_issuance_budget','update')
      or has_table_privilege('service_role','public.vetmate_google_challenges','update')
      or has_table_privilege('service_role','public.vetmate_google_challenges','truncate')
      or has_table_privilege('service_role','public.vetmate_google_challenges','trigger');`), "f");
    await assert.rejects(service("update public.vetmate_google_issuance_budget set issued=0;"), error => error.pgCode === "42501");
  });
  await t.test("both issuers count once, validate input and override expiry to five minutes", async () => {
    await reset();
    assert.equal(await service(legacy()), "0");
    assert.equal(await service(rpc()), "0");
    assert.equal(await budget(), "2"); assert.equal(await count(), "2");
    assert.equal(await sql("select bool_and(expires_at between clock_timestamp()+interval '290 seconds' and clock_timestamp()+interval '300 seconds') from public.vetmate_google_challenges;"), "t");
    await assert.rejects(service(legacy(token(), token(), "https://attacker.invalid")), error => error.pgCode === "22023");
    await assert.rejects(service(rpc("invalid", token())), error => error.pgCode === "22023");
    assert.equal(await budget(), "2");
  });
  await t.test("72 concurrent mixed issuances accept exactly 60; legacy cannot bypass quota", async () => {
    await reset(); const results = await mixed(72);
    assert.equal(results.filter(result => result === "issued").length, 60);
    assert.equal(results.filter(result => result === "limited").length, 12);
    assert.equal(await count(), "60"); assert.equal(await budget(), "60");
    const retry = Number(await service(rpc())); assert.ok(retry >= 1 && retry <= 60);
    await assert.rejects(service(legacy()), error => error.pgCode === "P4290");
    assert.equal(await budget(), "60");
  });
  await t.test("window reset and app rollback to legacy insertion preserve enforcement", async () => {
    await sql("update public.vetmate_google_issuance_budget set window_started_at=clock_timestamp()-interval '61 seconds';");
    assert.equal(await service(legacy()), "0"); assert.equal(await budget(), "1");
    assert.equal(await service(rpc()), "0"); assert.equal(await budget(), "2");
  });
  await t.test("legacy bulk insertion cannot bypass quota and rolls back atomically", async () => {
    await reset();
    await assert.rejects(service(`insert into public.vetmate_google_challenges
      select md5(i::text)||md5(i::text),repeat('a',64),'http://localhost:3000',
        clock_timestamp()+interval '1 day' from generate_series(1,61) i;`), error => error.pgCode === "P4290");
    assert.equal(await count(), "0"); assert.equal(await budget(), "0");
    assert.equal(await service(legacy()), "0"); assert.equal(await budget(), "1");
  });
  await t.test("mixed concurrent issuers cannot exceed 300 outstanding challenges", async () => {
    await reset(); await seed(299); const results = await mixed(12);
    assert.equal(results.filter(result => result === "issued").length, 1);
    assert.equal(await count(), "300"); assert.equal(await budget(), "1");
  });
  await t.test("both paths clean expired challenges; RPC cleanup commits on denial", async () => {
    for (const oldPath of [true, false]) {
      await reset(); await seed(300);
      await sql("update public.vetmate_google_challenges set expires_at=clock_timestamp()-interval '1 second';");
      assert.equal(await attempt(oldPath), "issued"); assert.equal(await count(), "1");
    }
    await sql("update public.vetmate_google_challenges set expires_at=clock_timestamp()-interval '1 second'; update public.vetmate_google_issuance_budget set issued=60;");
    assert.ok(Number(await service(rpc())) > 0);
    assert.equal(await count(), "0"); assert.equal(await budget(), "60");
  });
  await t.test("rollback and unexpected insertion errors do not consume quota", async () => {
    await reset(); await sql("begin; set local role service_role;" + legacy() + "rollback;");
    assert.equal(await count(), "0"); assert.equal(await budget(), "0");
    const nonce = token(), csrf = token(); await service(legacy(nonce, csrf));
    await assert.rejects(service(rpc(nonce, csrf)), error => error.pgCode === "23505");
    assert.equal(await budget(), "1");
    await sql("update public.vetmate_google_challenges set expires_at=clock_timestamp()-interval '1 second'; update public.vetmate_google_issuance_budget set issued=60;");
    await assert.rejects(service(legacy()), error => error.pgCode === "P4290");
    assert.equal(await count(), "1", "legacy rejection also rolls back cleanup of bounded rows");
  });
  await t.test("CSRF/origin/expiry checks and concurrent replay prevention are unchanged", async () => {
    await reset(); const nonce = token(), csrf = token(); await service(rpc(nonce, csrf));
    const consume = (c = csrf, origin = "http://localhost:3000") =>
      `select public.vetmate_consume_google_challenge('${nonce}','${c}','${origin}');`;
    assert.equal(await service(consume(token())), "f");
    assert.equal(await service(consume(csrf, "http://localhost:3001")), "f");
    const results = await Promise.all(Array.from({ length: 8 }, () => service(consume())));
    assert.equal(results.filter(result => result === "t").length, 1);
    await service(legacy(nonce, csrf));
    await sql(`update public.vetmate_google_challenges set expires_at=clock_timestamp()-interval '1 second' where nonce_hash='${nonce}';`);
    assert.equal(await service(consume()), "f");
  });
});
