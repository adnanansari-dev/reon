import assert from "node:assert/strict";
import test from "node:test";
import * as crypto from "node:crypto";
import { createRequire } from "node:module";
import * as policy from "../lib/auth/gis-policy.ts";
import * as redirects from "../lib/auth/redirects.ts";
import { loadTypeScript } from "./helpers/load-typescript.mjs";

const { NextResponse } = createRequire(import.meta.url)("next/server");
function issuer(result, calls = []) {
  return loadTypeScript("../../lib/auth/gis.ts", {
    "server-only": {}, "node:crypto": crypto, "./gis-policy": policy,
    "./supabase": { sessionDatabase: () => ({ rpc: async (name, args) => {
      calls.push({ name, args }); return result;
    } }) },
  });
}

test("issuer sends hashes only and consumes a database quota before returning credentials", async () => {
  const calls = [];
  const { issueChallenge } = issuer({ data: 0, error: null }, calls);
  const first = await issueChallenge("http://localhost:3000");
  const second = await issueChallenge("http://localhost:3000");
  assert.notEqual(first.nonce, second.nonce);
  assert.notEqual(first.csrf, second.csrf);
  assert.equal(calls[0].name, "vetmate_issue_google_challenge");
  assert.deepEqual(Object.keys(calls[0].args).sort(), ["p_csrf_hash", "p_nonce_hash", "p_origin"]);
  assert.equal(calls[0].args.p_nonce_hash, policy.hash(first.nonce));
  assert.equal(calls[0].args.p_csrf_hash, policy.hash(first.csrf));
  assert.equal(first.hashedNonce, policy.hash(first.nonce));
});

test("quota denial and missing/malformed database responses fail closed without fallback", async () => {
  const limited = issuer({ data: 47, error: null });
  await assert.rejects(limited.issueChallenge("http://localhost:3000"), error =>
    error instanceof limited.ChallengeLimitError && error.retryAfter === 47);
  for (const result of [
    { data: null, error: { code: "PGRST202" } },
    ...[null, true, "0", -1, 301, 0.5].map(data => ({ data, error: null })),
  ]) {
    await assert.rejects(issuer(result).issueChallenge("http://localhost:3000"), /Challenge unavailable/);
  }
});

function challengeRoute(gis) {
  const route = loadTypeScript("../../app/api/auth/google/challenge/route.ts", {
    "next/server": { NextResponse }, "@/lib/auth/gis": gis,
    "@/lib/auth/gis-policy": policy, "@/lib/auth/redirects": redirects,
    "@/lib/auth/session": { cookieOptions: () => ({ httpOnly: true, secure: false, sameSite: "lax", path: "/" }) },
  });
  return route;
}

test("challenge endpoint reports rate limits and service failures without exposing details", async () => {
  process.env.NODE_ENV = "development";
  process.env.VERCEL_ENV = "development";
  process.env.APP_ORIGIN = "http://localhost:3000";
  process.env.AUTH_GOOGLE_ID = "synthetic-client-id";
  process.env.SUPABASE_SECRET_KEY = "synthetic-secret";
  const request = () => new Request("http://localhost:3000/api/auth/google/challenge", {
    method: "POST", headers: { origin: "http://localhost:3000" },
  });
  const limited = issuer({ data: 30, error: null });
  const response = await challengeRoute(limited).POST(request());
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("retry-after"), "30");
  assert.equal(response.headers.get("set-cookie"), null);
  const unavailable = await challengeRoute(issuer({ data: null, error: {} })).POST(request());
  assert.equal(unavailable.status, 503);
  assert.equal(unavailable.headers.get("cache-control"), "no-store");
  assert.doesNotMatch(await unavailable.text(), /PGRST|synthetic-secret/);
});

test("successful challenge retains five-minute HTTP-only cookies and origin checks precede issuance", async () => {
  let issued = 0;
  const gis = issuer({ data: 0, error: null });
  const route = challengeRoute({ ...gis, issueChallenge: async origin => {
    issued++; return gis.issueChallenge(origin);
  } });
  const bad = await route.POST(new Request("http://localhost:3000/api/auth/google/challenge", {
    method: "POST", headers: { origin: "https://attacker.invalid" },
  }));
  assert.equal(bad.status, 400);
  assert.equal(issued, 0);
  const response = await route.POST(new Request("http://localhost:3000/api/auth/google/challenge", {
    method: "POST", headers: { origin: "http://localhost:3000" },
  }));
  assert.equal(response.status, 200);
  const cookies = response.cookies.getAll();
  assert.equal(cookies.length, 2);
  for (const cookie of cookies) {
    assert.equal(cookie.httpOnly, true);
    assert.equal(cookie.maxAge, 300);
    assert.equal(cookie.sameSite, "lax");
  }
  const payload = await response.json();
  const nonceCookie = cookies.find(cookie => cookie.name === policy.challengeCookie("http://localhost:3000"));
  assert.equal(payload.nonce, policy.hash(nonceCookie.value));
});
