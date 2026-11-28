import assert from "node:assert/strict";
import test from "node:test";
import { loadTypeScript } from "./helpers/load-typescript.mjs";
import * as redirects from "../lib/auth/redirects.ts";
import * as policy from "../lib/auth/ssr-policy.ts";

function fixture({ verified = true, allowed = true, revokeError = false, signoutError = false } = {}) {
  const calls = [], removed = [];
  const client = { auth: {
    getSession: async () => ({ data: { session: { access_token: "synthetic" } } }),
    getUser: async token => { calls.push(["verify", token]); return { data: { user: verified ? { id: "user", email_confirmed_at: "date" } : null } }; },
    admin: { signOut: async (_token, scope) => { calls.push(["signout", scope]); return { error: signoutError }; } },
  } };
  const db = { rpc: (name, args) => {
    calls.push([name, args]);
    return name === "vetmate_authorize_ssr" ? { maybeSingle: async () => ({ data: allowed ? { user_id: "user" } : null }) } : { error: revokeError };
  } };
  const jar = { getAll: () => [{ name: "vetmate-auth.0" }, { name: "vetmate-auth.1" }, { name: "unrelated" }], set: (name,value,options) => removed.push({ name,value,options }) };
  const authModule = loadTypeScript("../../lib/auth/session.ts", {
    "server-only": {}, "react": { cache: fn => fn },
    "next/headers": { cookies: async () => jar }, "next/navigation": { redirect: () => { throw new Error("redirect"); } },
    "./supabase": { providerClient: async () => client, sessionDatabase: () => db },
    "./redirects": redirects, "./ssr-policy": { verifiedSessionId: () => "verified-session" },
  });
  return { module: authModule, calls, removed };
}

test("authorization verifies exact token before policy lookup; denied policy cannot authenticate", async () => {
  for (const allowed of [true,false]) {
    const f = fixture({ allowed });
    assert.equal(Boolean(await f.module.currentUser()), allowed);
    assert.equal(f.calls[0][0], "verify");
    assert.equal(f.calls[1][0], "vetmate_authorize_ssr");
    assert.equal(f.calls[1][1].p_session, "verified-session");
  }
  const f = fixture({ verified: false });
  assert.equal(await f.module.currentUser(), null);
  assert.equal(f.calls.length, 1);
});

test("local/global logout revoke application access before provider logout and remove every chunk", async () => {
  process.env.APP_ORIGIN = "http://localhost:3000";
  process.env.NODE_ENV = "development";
  process.env.VERCEL_ENV = "development";
  for (const global of [false,true]) {
    const f = fixture(); await f.module.endSession(global);
    assert.equal(f.calls[1][0], "vetmate_revoke_ssr");
    assert.equal(f.calls[1][1].p_global, global);
    assert.deepEqual(f.calls[2], ["signout", global ? "global" : "local"]);
    assert.deepEqual(f.removed.map(c => c.name), ["vetmate-auth.0", "vetmate-auth.1"]);
    assert.ok(f.removed.every(c => c.options.maxAge === 0 && c.options.httpOnly));
  }
});

test("revocation failure does not falsely report logout; provider failure keeps a retry path", async () => {
  const f = fixture({ revokeError: true });
  await assert.rejects(f.module.endSession(), /retry/);
  assert.equal(f.calls.some(c => c[0] === "signout"), false);
  const g = fixture({ signoutError: true });
  assert.equal(await g.module.endSession(), "provider-pending");
  assert.equal(g.calls[1][0], "vetmate_revoke_ssr");
});

test("host-only cookie policy and session ID validation", () => {
  for (const mode of ["development", "production"]) {
    process.env.NODE_ENV = mode;
    const options = policy.ssrOptions();
    assert.equal(options.httpOnly, true);
    assert.equal(options.sameSite, "lax");
    assert.equal(options.domain, undefined);
    assert.equal(options.secure, mode === "production");
  }
  const id = "00000000-0000-4000-8000-000000000001";
  const token = "header." + Buffer.from(JSON.stringify({ session_id: id })).toString("base64url") + ".sig";
  assert.equal(policy.verifiedSessionId(token), id);
  for (const token of ["", "invalid", "a." + Buffer.from('{"session_id":"bad"}').toString("base64url")]) assert.throws(() => policy.verifiedSessionId(token), /Invalid provider/);
});
