import assert from "node:assert/strict";
import test from "node:test";
import { challengeCookie, csrfCookie, equalTokens, hash } from "../lib/auth/gis-policy.ts";
import { requestOrigin } from "../lib/auth/redirects.ts";

test("GIS request origin must exactly match a supported local port or production", () => {
  for (const origin of ["http://localhost:3000", "http://localhost:3001", "https://vetmate.vercel.app"]) {
    process.env.NODE_ENV = origin.startsWith("https:") ? "production" : "development";
    process.env.VERCEL_ENV = process.env.NODE_ENV;
    process.env.APP_ORIGIN = origin;
    assert.equal(requestOrigin(new Request(origin + "/api/auth/google/verify", {
      method: "POST", headers: { origin, "sec-fetch-site": "same-origin" },
    })), origin);
    for (const forged of ["https://attacker.invalid", origin + ".attacker.invalid"]) {
      assert.throws(() => requestOrigin(new Request(origin + "/api/auth/google/verify", {
        method: "POST", headers: { origin: forged },
      })));
    }
    assert.throws(() => requestOrigin(new Request(origin + "/api/auth/google/verify", {
      method: "POST", headers: { origin, "sec-fetch-site": "cross-site" },
    })));
  }
});

test("challenge cookies are port separated and CSRF tokens require exact equality", () => {
  assert.notEqual(challengeCookie("http://localhost:3000"), challengeCookie("http://localhost:3001"));
  assert.notEqual(csrfCookie("http://localhost:3000"), csrfCookie("http://localhost:3001"));
  assert.equal(equalTokens("a-token", "a-token"), true);
  assert.equal(equalTokens("a-token", "b-token"), false);
  assert.equal(equalTokens("a-token", "a-token-extra"), false);
  assert.match(hash("synthetic nonce"), /^[a-f0-9]{64}$/);
});
