import assert from "node:assert/strict";
import test from "node:test";
import { createServerClient } from "@supabase/ssr";
import { ssrOptions } from "../lib/auth/ssr-policy.ts";

test("official SSR SDK round-trips chunked sessions and removes stale chunks on logout", async () => {
  const jar = new Map();
  const changes = [];
  const user = { id: "00000000-0000-4000-8000-000000000001", email: "synthetic@example.invalid", user_metadata: { padding: "a".repeat(12000) } };
  const token = [ { alg: "HS256", typ: "JWT" }, { sub: user.id, exp: Math.floor(Date.now()/1000)+3600 } ]
    .map(value => Buffer.from(JSON.stringify(value)).toString("base64url")).join(".") + ".c2ln";
  const make = () => createServerClient("https://synthetic.supabase.co", "synthetic-key", {
    cookieOptions: { name: "vetmate-auth", ...ssrOptions() },
    global: { fetch: async url => new Response(JSON.stringify(String(url).includes("/user") ? user : {}), { status: 200, headers: { "Content-Type": "application/json" } }) },
    cookies: {
      getAll: () => [...jar].map(([name,value]) => ({ name,value })),
      setAll: values => values.forEach(({ name,value,options }) => {
        changes.push({ name,options });
        if (options.maxAge === 0) jar.delete(name); else jar.set(name,value);
      }),
    },
  });
  const first = make();
  const { error } = await first.auth.setSession({ access_token: token, refresh_token: "synthetic-refresh" });
  assert.equal(error, null);
  assert.ok(jar.size > 1, "large session must be chunked");
  const restored = make();
  assert.equal((await restored.auth.getSession()).data.session.access_token, token);
  assert.equal((await restored.auth.getUser()).data.user.id, user.id);
  assert.equal((await restored.auth.signOut({ scope: "local" })).error, null);
  assert.equal(jar.size, 0);
  assert.ok(changes.some(c => c.options.maxAge === 0));
});
