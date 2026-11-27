import assert from "node:assert/strict";
import test from "node:test";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { setTimeout } from "node:timers/promises";

// Run after `next build`. A real production server catches proxy errors that a
// direct function test misses. No valid sessions or Supabase requests are used.
test("production HTTP: anonymous protected pages redirect instead of returning 500", { timeout: 30_000 }, async t => {
  const listener = createServer();
  await new Promise(resolve => listener.listen(0, "127.0.0.1", resolve));
  const port = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  const origin = "https://vetmate.vercel.app";
  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    cwd: new URL("../", import.meta.url),
    env: { ...process.env, NODE_ENV: "production", VERCEL_ENV: "production", APP_ORIGIN: origin, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: "ignore",
  });
  t.after(async () => {
    if (child.exitCode === null) {
      const stopped = new Promise(resolve => child.once("exit", resolve));
      child.kill(); await stopped;
    }
  });
  const base = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let attempt = 0; attempt < 100; attempt++) {
    if (child.exitCode !== null) throw new Error("Production server exited before HTTP verification.");
    try {
      const response = await fetch(base + "/auth", { signal: AbortSignal.timeout(1000) });
      await response.arrayBuffer();
      if (response.status === 200) { ready = true; break; }
    } catch { /* Wait for the listener to become ready. */ }
    await setTimeout(100);
  }
  assert.equal(ready, true, "production server started");
  for (const path of ["/onboarding", "/livestock-dashboard", "/vet-dashboard"]) {
    await t.test(path, async () => {
      const response = await fetch(base + path + "?next=https://attacker.invalid", {
        redirect: "manual", headers: { "x-forwarded-host": "attacker.invalid" },
      });
      await response.arrayBuffer();
      assert.equal(response.status, 307);
      assert.equal(response.headers.get("location"), origin + "/auth");
      assert.match(response.headers.get("cache-control"), /no-store/);
      // A cookie's mere presence cannot authenticate the request at page level.
      const invalid = await fetch(base + path, {
        redirect: "manual", headers: { cookie: "vetmate-session=synthetic-invalid" },
      });
      await invalid.arrayBuffer();
      assert.equal(invalid.status, 307);
      assert.equal(new URL(invalid.headers.get("location"), base).pathname, "/auth");
    });
  }
});
