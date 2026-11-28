import assert from "node:assert/strict";
import test from "node:test";
import { PassThrough } from "node:stream";
import { createSql } from "./helpers/gis-postgres.mjs";

// Synthetic credentials only. These tests never start psql or contact a DB.
const password = "synthetic p@ss:/?#%";
const connection = `postgresql://postgres:${encodeURIComponent(password)}@127.0.0.1:5432/vetmate_day022_test`;
function stub(result = {}) {
  const calls = [];
  const run = (file, args, options, callback) => {
    const stdin = new PassThrough();
    let query = "";
    stdin.on("data", chunk => { query += chunk; });
    stdin.on("finish", () => {
      calls.push({ file, args, options, query });
      callback(result.error, result.stdout ?? " t\r\n", result.stderr);
    });
    return { stdin };
  };
  return { run, calls };
}

test("psql uses explicit password-free -d URI, isolated PG environment and stdin SQL", async () => {
  const fake = stub();
  const env = { PATH: "synthetic-path", SystemRoot: "C:\\Windows", VETMATE_TEST_DATABASE_URL: connection };
  for (const key of ["PGDATABASE", "PGUSER", "PGPASSWORD", "PGHOST", "PGHOSTADDR", "PGPORT",
    "PGSERVICE", "PGSERVICEFILE", "PGSYSCONFDIR", "PGPASSFILE", "PGOPTIONS", "PGSSLMODE",
    "PGSSLKEY", "PGSSLROOTCERT", "PGCLIENTENCODING", "pguser", "PgHostAddr"]) {
    env[key] = "inherited-untrusted-setting";
  }
  const original = { ...env };
  const sql = createSql(connection, { env, run: fake.run });
  assert.equal(await sql("select true;"), "t");
  const { file, args, options, query } = fake.calls[0];
  assert.equal(file, "psql");
  assert.equal(args[args.indexOf("-d") + 1], "postgresql://postgres@127.0.0.1:5432/vetmate_day022_test");
  assert.deepEqual(args, ["-X", "-w", "-qAt", "-d", "postgresql://postgres@127.0.0.1:5432/vetmate_day022_test",
    "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=sqlstate"]);
  assert.deepEqual(options.env, { PATH: env.PATH, SystemRoot: env.SystemRoot, PGPASSWORD: password });
  assert.equal(options.timeout, 20_000);
  assert.equal(options.windowsHide, true);
  assert.ok(!options.shell);
  assert.equal(query, "select true;");
  assert.deepEqual(env, original, "parent environment must remain unchanged");
  assert.ok(!JSON.stringify(args).includes(password));
  assert.ok(!JSON.stringify(args).includes(encodeURIComponent(password)));
});

test("local-only destination guards reject unsafe URLs before starting psql without echoing input", () => {
  const fake = stub();
  for (const url of ["invalid-secret-url", connection.replace("postgresql:", "https:"),
    connection.replace("127.0.0.1", "remote.invalid"), connection.replace("vetmate_day022_test", "postgres"),
    connection + "?host=remote.invalid", connection + "#secret-fragment", connection + "?", connection + "#",
    "postgresql://127.0.0.1/vetmate_day022_test", connection.replace(encodeURIComponent(password), "%ZZ"),
    connection.replace(encodeURIComponent(password), "%00")]) {
    assert.throws(() => createSql(url, { env: {}, run: fake.run }), error => {
      assert.ok(!error.message.includes(url));
      assert.ok(!error.message.includes(password));
      assert.ok(!error.message.includes(encodeURIComponent(password)));
      assert.equal(error.cause, undefined);
      return true;
    });
  }
  assert.equal(fake.calls.length, 0);
});

test("both PostgreSQL schemes and every approved loopback host remain supported", async () => {
  for (const scheme of ["postgres", "postgresql"]) {
    for (const host of ["localhost", "127.0.0.1", "[::1]"]) {
      const fake = stub();
      await createSql(`${scheme}://postgres@${host}/vetmate_day022_test`, { env: {}, run: fake.run })("select true;");
      assert.equal(fake.calls[0].options.env.PGPASSWORD, "");
    }
  }
});

test("diagnostics classify failures, preserve SQLSTATE assertions and discard private output", async () => {
  for (const [error, expected] of [
    [{ code: "ENOENT" }, /not found on PATH/],
    [{ code: "EACCES" }, /permission denied/],
    [{ code: "EPERM" }, /permission denied/],
    [{ killed: true }, /20-second limit/],
    [{ code: "ERR_CHILD_PROCESS_STDIO_MAXBUFFER" }, /allowed buffer/],
    [{ code: 2 }, /could not connect/],
    [{ code: 3 }, /exited with code 3/],
    [{ code: "private-unexpected-code" }, /check local database setup/],
  ]) {
    const fake = stub({ error: { ...error, message: connection },
      stderr: `ERROR:  P4290\n${connection}\nprivate SQL`, stdout: connection });
    await assert.rejects(createSql(connection, { env: {}, run: fake.run })("private SQL"), failure => {
      assert.match(failure.message, expected);
      assert.match(failure.message, /SQLSTATE P4290/);
      assert.equal(failure.pgCode, "P4290");
      assert.equal(failure.cause, undefined);
      for (const secret of [password, encodeURIComponent(password), connection, "private SQL", "private-unexpected-code"]) {
        assert.ok(!JSON.stringify(failure).includes(secret));
        assert.ok(!failure.stack.includes(secret));
      }
      return true;
    });
  }
  for (const pgCode of ["42501", "22023", "23505"]) {
    const fake = stub({ error: { code: 3 }, stderr: `ERROR:  ${pgCode}\n` });
    await assert.rejects(createSql(connection, { env: {}, run: fake.run })("select true;"), { pgCode });
  }
});

test("synchronous process startup failures are sanitized too", async () => {
  await assert.rejects(createSql(connection, { env: {}, run: () => { throw new Error(connection); } })("select true;"), error => {
    assert.match(error.message, /check local database setup/);
    assert.ok(!error.stack.includes(connection));
    assert.equal(error.cause, undefined);
    return true;
  });
});
