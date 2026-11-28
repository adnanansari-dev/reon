import { execFile } from "node:child_process";

// No .env files read. Validate before starting any process or sending SQL.
export function createSql(connection, { env = process.env, run = execFile } = {}) {
  let target;
  try {
    target = new URL(connection);
  } catch {
    throw new Error("Invalid test database URL; expected a local PostgreSQL URI.");
  }
  if (!["postgres:", "postgresql:"].includes(target.protocol)) {
    throw new Error("Test database URL must use postgres: or postgresql:.");
  }
  if (!["localhost", "127.0.0.1", "[::1]"].includes(target.hostname)) {
    throw new Error("Test database URL must point to local PostgreSQL only.");
  }
  if (target.pathname !== "/vetmate_day022_test") {
    throw new Error("Test database URL must use the dedicated vetmate_day022_test database.");
  }
  if (target.search || target.hash || connection.includes("?") || connection.includes("#")) {
    throw new Error("Test database URL must not contain libpq parameters or a fragment.");
  }
  if (!target.username) {
    throw new Error("Test database URL must specify a PostgreSQL username explicitly.");
  }
  let password;
  try {
    password = decodeURIComponent(target.password);
    decodeURIComponent(target.username);
  } catch {
    throw new Error("Test database URL contains invalid credential encoding.");
  }
  if (password.includes("\0")) {
    throw new Error("Test database URL contains an invalid password character.");
  }
  target.password = "";
  // Windows environment keys are case-insensitive. Remove every inherited PG*
  // variable, including differently cased duplicates, before setting our own.
  const childEnv = Object.fromEntries(Object.entries(env).filter(([key]) =>
    !/^PG/i.test(key) && key.toUpperCase() !== "VETMATE_TEST_DATABASE_URL"));
  childEnv.PGPASSWORD = password;

  return query => new Promise((resolve, reject) => {
    const fail = (error, stderr = "") => {
      // Never attach the original error/cause: execFile includes command args,
      // and stderr may contain credentials, SQL, or other private values.
      const pgCode = stderr.match(/(?:ERROR|FATAL):\s+([A-Z0-9]{5})\b/)?.[1];
      let detail = "psql failed; check local database setup";
      if (error.code === "ENOENT") detail = "psql was not found on PATH";
      else if (error.code === "EACCES" || error.code === "EPERM") detail = "psql could not be started (permission denied)";
      else if (error.killed) detail = "psql timed out or was terminated (20-second limit)";
      else if (error.code === "ERR_CHILD_PROCESS_STDIO_MAXBUFFER") detail = "psql output exceeded the allowed buffer";
      else if (error.code === 2) detail = "psql could not connect; check local server, port, username and password";
      else if (Number.isInteger(error.code)) detail = `psql exited with code ${error.code}`;
      const failure = new Error(`Local PostgreSQL verification failed: ${detail}${pgCode ? `; SQLSTATE ${pgCode}` : ""}.`);
      failure.pgCode = pgCode;
      reject(failure);
    };
    try {
      // Use argv directly (no shell). Keep the password out of process args and
      // disable startup files and password prompts for unattended Windows runs.
      const child = run("psql", ["-X", "-w", "-qAt", "-d", target.href,
        "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=sqlstate"], {
        env: childEnv, timeout: 20_000, windowsHide: true,
      }, (error, stdout, stderr) => {
        if (error) fail(error, stderr);
        else resolve(stdout.trim());
      });
      child.stdin.on("error", () => { /* execFile reports process failures. */ });
      child.stdin.end(query);
    } catch (error) {
      fail(error);
    }
  });
}
