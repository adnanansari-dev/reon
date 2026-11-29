import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer, request } from "node:http";
import { fileURLToPath } from "node:url";
import { setTimeout as pause } from "node:timers/promises";

// Preserve raw slashes/dot segments for Next to normalize. Only loopback is
// reachable through this client. Never attach request data to diagnostics.
export function httpRequest(port, path, { method = "GET", headers = {} } = {}) {
  assert.ok(path.startsWith("/") && !/[\r\n]/.test(path));
  return new Promise((resolve, reject) => {
    const outgoing = request({ hostname: "127.0.0.1", port, path, method, headers }, response => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", chunk => { body += chunk; });
      response.on("end", () => resolve({ status: response.statusCode, headers: response.headers, body }));
      response.on("error", () => reject(new Error("Test response failed.")));
    });
    outgoing.on("error", () => reject(new Error("Loopback test request failed.")));
    outgoing.setTimeout(5000, () => outgoing.destroy());
    outgoing.end();
  });
}

export async function startOfflineServer(t, configuration = {}) {
  const listener = createServer();
  await new Promise(resolve => listener.listen(0, "127.0.0.1", resolve));
  const port = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  const child = spawn(process.execPath, [
    "--require", fileURLToPath(new URL("./offline-server.cjs", import.meta.url)),
    "node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port),
  ], {
    cwd: new URL("../../", import.meta.url),
    env: {
      ...process.env, __NEXT_PROCESSED_ENV: "true", NEXT_TELEMETRY_DISABLED: "1",
      NODE_ENV: "production", VERCEL_ENV: "preview", APP_ORIGIN: "",
      SUPABASE_URL: "", SUPABASE_PUBLISHABLE_KEY: "", SUPABASE_SECRET_KEY: "",
      AUTH_GOOGLE_ID: "", GEMINI_API_KEY: "", GEMINI_API_KEY_SECONDARY: "", GEMINI_API_KEY_BACKUP: "",
      ...configuration,
    },
    stdio: ["ignore", "ignore", "ignore", "ipc"], windowsHide: true,
  });
  let startupError = false;
  child.on("error", () => { startupError = true; });
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null && !startupError) {
      const stopped = new Promise(resolve => child.once("exit", resolve));
      child.kill(); await stopped;
    }
  });
  let ready = false;
  for (let attempt = 0; attempt < 100; attempt++) {
    if (startupError || child.exitCode !== null) throw new Error("Offline test server failed to start.");
    try {
      if ((await httpRequest(port, "/favicon.ico")).status === 200) { ready = true; break; }
    } catch { /* Wait for startup. */ }
    await pause(100);
  }
  assert.ok(ready, "production test server started");
  let sequence = 0;
  const fetchAttempts = () => new Promise((resolve, reject) => {
    const id = ++sequence;
    const cleanup = () => { clearTimeout(timer); child.off("message", receive); };
    const receive = message => {
      if (message?.type === "vetmate:fetch-count" && message.id === id) {
        cleanup();
        if (Number.isSafeInteger(message.attempts) && message.attempts >= 0) resolve(message.attempts);
        else reject(new Error("Invalid fetch-count response."));
      }
    };
    const timer = setTimeout(() => { cleanup(); reject(new Error("Fetch-count response timed out.")); }, 3000);
    child.on("message", receive);
    child.send({ type: "vetmate:fetch-count", id }, error => {
      if (error) { cleanup(); reject(new Error("Fetch-count IPC failed.")); }
    });
  });
  // Missing instrumentation must fail rather than masquerade as zero calls.
  assert.equal(await fetchAttempts(), 0, "fresh process starts with zero fetch attempts");
  return { port, request: (path, options) => httpRequest(port, path, options), fetchAttempts };
}

export function assertNoStore(response) {
  assert.match(response.headers["cache-control"], /private.*no-store/);
  assert.equal(response.headers["cdn-cache-control"], "no-store");
  assert.equal(response.headers["vercel-cdn-cache-control"], "no-store");
}
