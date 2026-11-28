import assert from "node:assert/strict";

// Called only AFTER the local-only empty-database GIS harness has validated
// its destination. These minimal auth fixtures are never installed in Supabase.
export async function ssrDatabaseTests(t, sql, migration) {
  assert.equal(await sql("select to_regnamespace('auth') is null;"), "t");
  await sql(`create schema auth;
    create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,banned_until timestamptz);
    create table auth.sessions(id uuid primary key,user_id uuid,created_at timestamptz default now(),not_after timestamptz);`);
  t.after(async () => {
    await sql(`drop function if exists public.vetmate_prune_ssr_sessions(),public.vetmate_register_ssr(uuid,uuid),public.vetmate_authorize_ssr(uuid,uuid),public.vetmate_revoke_ssr(uuid,uuid,boolean),public.vetmate_current_user(text),public.vetmate_legacy_current_user(text),public.vetmate_reserve_chat(uuid);
      drop table if exists public.vetmate_ssr_sessions,public.vetmate_ssr_revocations,public.vetmate_sessions,public.vetmate_profiles,public.vetmate_chat_access;
      drop schema auth cascade;`);
  });
  await sql(migration("001_google_sessions.sql"));
  await sql(migration("004_ssr_sessions.sql"));
  const user = "00000000-0000-4000-8000-000000000001";
  const sid = "00000000-0000-4000-8000-000000000002";
  const other = "00000000-0000-4000-8000-000000000003";
  await sql(`insert into auth.users values('${user}','synthetic@example.invalid',now(),null);
    insert into public.vetmate_profiles(user_id,full_name) values('${user}','Existing profile');`);
  const service = query => sql("set role service_role;" + query);
  const register = () => service(`select public.vetmate_register_ssr('${user}','${sid}');`);
  const authorize = () => service(`select count(*) from public.vetmate_authorize_ssr('${user}','${sid}');`);
  const reset = async () => {
    await sql(`delete from public.vetmate_ssr_sessions;delete from public.vetmate_ssr_revocations;delete from auth.sessions;
      insert into auth.sessions(id,user_id) values('${sid}','${user}'),('${other}','${user}');`);
    assert.equal(await register(), "t");
  };
  await t.test("SSR registration preserves profiles and browser roles cannot access policy", async () => {
    await reset(); assert.equal(await authorize(), "1");
    assert.equal(await sql("select full_name from public.vetmate_profiles;"), "Existing profile");
    for (const role of ["anon", "authenticated"]) {
      await assert.rejects(sql(`set role ${role};select public.vetmate_register_ssr('${user}','${sid}');`), { pgCode: "42501" });
    }
  });
  for (const [label, change] of [
    ["idle", "last_active_at=clock_timestamp()-interval '30 days'"],
    ["absolute", "created_at=clock_timestamp()-interval '90 days'"],
  ]) {
    await t.test(`SSR ${label} expiry is persisted and cannot be revived by registration`, async () => {
      await reset(); await sql(`update public.vetmate_ssr_sessions set ${change};`);
      assert.equal(await authorize(), "0"); assert.equal(await register(), "f");
      assert.equal(await sql("select revoked_at is not null from public.vetmate_ssr_sessions;"), "t");
    });
  }
  await t.test("SSR local revocation leaves other sessions usable; global revocation blocks delayed registration", async () => {
    await reset();
    await service(`select public.vetmate_register_ssr('${user}','${other}');select public.vetmate_revoke_ssr('${user}','${sid}',false);`);
    assert.equal(await authorize(), "0");
    assert.equal(await service(`select count(*) from public.vetmate_authorize_ssr('${user}','${other}');`), "1");
    await service(`select public.vetmate_revoke_ssr('${user}','${other}',true);`);
    await sql("delete from public.vetmate_ssr_sessions;");
    assert.equal(await register(), "f");
  });
  await t.test("SSR missing provider session denies access permanently", async () => {
    await reset(); await sql(`delete from auth.sessions where id='${sid}';`);
    assert.equal(await authorize(), "0");
  });
  await t.test("SSR concurrent authorization and revocation cannot revive a revoked session", async () => {
    await reset();
    await Promise.all([authorize(), service(`select public.vetmate_revoke_ssr('${user}','${sid}',false);`), authorize()]);
    assert.equal(await authorize(), "0"); assert.equal(await register(), "f");
  });
  await t.test("additive grants, guarded legacy rollback, retirement and rollback preserve revocation", async () => {
    await reset();
    const legacyHash = "a".repeat(64);
    await service(`insert into public.vetmate_sessions(token_hash,user_id,provider_session_id) values('${legacyHash}','${user}','${sid}');`);
    assert.equal(await service(`select count(*) from public.vetmate_current_user('${legacyHash}');`), "1");
    await service(`select public.vetmate_revoke_ssr('${user}','${sid}',true);`);
    assert.equal(await service(`select count(*) from public.vetmate_current_user('${legacyHash}');`), "0");
    await sql(migration("005_retire_legacy_sessions.sql"));
    await assert.rejects(service(`select * from public.vetmate_current_user('${legacyHash}');`), { pgCode: "42501" });
    await sql("grant execute on function public.vetmate_current_user(text) to service_role;grant select,insert,update,delete on public.vetmate_sessions to service_role;");
    assert.equal(await service(`select count(*) from public.vetmate_current_user('${legacyHash}');`), "0");
    for (const table of ["vetmate_ssr_sessions","vetmate_ssr_revocations"]) {
      assert.equal(await sql(`select relrowsecurity from pg_class where oid='public.${table}'::regclass;`),"t");
      await assert.rejects(service(`select * from public.${table};`), { pgCode: "42501" });
    }
  });
  await t.test("retention keeps young revocations and rejects old provider sessions; cross-user IDs denied", async () => {
    await reset();
    await sql(`update auth.sessions set user_id='00000000-0000-4000-8000-000000000099' where id='${sid}';`);
    assert.equal(await authorize(), "0");
    await reset(); await service(`select public.vetmate_revoke_ssr('${user}','${sid}',false);`);
    assert.equal(await register(), "f");
    await sql(`update auth.sessions set created_at=clock_timestamp()-interval '91 days' where id='${sid}';delete from public.vetmate_ssr_sessions;`);
    assert.equal(await register(),"f");
  });

  await t.test("refresh cannot undo local logout; exact deadline and owner retention preserve denial", async () => {
    await reset();
    // Token rotation retains the provider session ID. A stale response writing
    // cookies after logout must still fail database authorization.
    await service(`select public.vetmate_revoke_ssr('${user}','${sid}',false);`);
    assert.equal(await authorize(),"0"); assert.equal(await register(),"f");
    await reset();
    await sql("update public.vetmate_ssr_sessions set last_active_at=clock_timestamp()-interval '30 days';");
    assert.equal(await authorize(),"0");
    assert.equal(await sql("select public.vetmate_prune_ssr_sessions();"),"0");
    assert.equal(await register(),"f");
  });

}
