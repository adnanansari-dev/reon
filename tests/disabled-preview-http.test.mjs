import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "node:http";
import { startOfflineServer, assertNoStore } from "./helpers/offline-http.mjs";

const identityCookies = "vetmate-auth=synthetic; vetmate-auth.0=synthetic; vetmate-session=synthetic; sb-synthetic-auth-token=synthetic";
const productionOrigin = "https://vetmate.vercel.app";

function assertDenied(response) {
  assert.ok(response.status >= 400 && response.status < 600, "request fails closed");
  assert.doesNotMatch(response.body, /Skip to features/);
  assert.equal(response.headers["set-cookie"], undefined);
  assert.match(response.headers["cache-control"], /no-store/);
}

// Run after next build. Exercise the real production router, proxy and landing
// components rather than the VM presentation stubs in the unit tests.
for (const configured of ["", "https://unapproved.invalid"]) {
  test(`preview HTTP renders anonymously and denies private requests with ${configured ? "unapproved" : "missing"} origin`, { timeout: 30_000 }, async t => {
    const server = await startOfflineServer(t, { APP_ORIGIN: configured });
    for (const cookie of ["", identityCookies]) {
      const headers = { cookie, "x-forwarded-host": "untrusted.invalid" };
      const response = await server.request("/", { headers });
      assert.equal(response.status, 200);
      for (const pattern of [/<main/, /Skip to features/, /aria-label="Primary"/, /id="features"/, /id="how-it-works"/]) assert.match(response.body, pattern);
      assert.equal(response.headers.location, undefined);
      assert.equal(response.headers["set-cookie"], undefined);
      assertNoStore(response);
      const head = await server.request("/", { method: "HEAD", headers });
      assert.equal(head.status, 200);
      assert.equal(head.body, "");
      assertNoStore(head);

      for (const path of ["/onboarding", "/livestock-dashboard", "/vet-dashboard", "/auth", "/auth/callback?code=synthetic", "/auth/logout", "/api/auth/google/challenge", "/api/chat", "/%61uth", "/auth%2fcallback", "/%6civestock-dashboard", "/api%2fchat", "/%2e%2e/auth", "/foo/../auth"]) {
        const denied = await server.request(path, { headers });
        assertDenied(denied);
        assertNoStore(denied);
      }
      for (const [path, canonical] of [["//auth", "/auth"], ["/auth/", "/auth"], ["/livestock-dashboard/", "/livestock-dashboard"], ["/api//chat", "/api/chat"]]) {
        const normalized = await server.request(path, { headers });
        assert.ok([307, 308].includes(normalized.status), "canonical redirect");
        assert.equal(normalized.headers.location, canonical);
        assertDenied(await server.request(canonical, { headers }));
      }
      const normalizedHome = await server.request("/livestock-dashboard/../", { headers });
      assert.equal(normalizedHome.status, 200);
      assert.match(normalizedHome.body, /Skip to features/);
      assertNoStore(normalizedHome);

      for (const method of ["POST", "PUT", "PATCH", "DELETE", "OPTIONS", "TRACE"]) {
        for (const path of ["/", "/auth", "/api/auth/google/verify", "/api/chat"]) {
          // TRACE may fail in Next before the proxy: require denial/no-store,
          // rather than a uniform status or proxy-specific CDN headers.
          assertDenied(await server.request(path, { method, headers }));
        }
      }
      for (const extra of [
        { "x-matched-path": "/livestock-dashboard", "x-invoke-path": "/livestock-dashboard", "x-middleware-rewrite": "/livestock-dashboard" },
        { "x-middleware-subrequest": "middleware:middleware:middleware:middleware:middleware", "x-vercel-env": "production" },
      ]) {
        const spoofed = { ...headers, ...extra };
        assertDenied(await server.request("/livestock-dashboard", { headers: spoofed }));
        const publicPage = await server.request("/?VERCEL_ENV=production&next=/livestock-dashboard", { headers: spoofed });
        assert.equal(publicPage.status, 200);
        assert.match(publicPage.body, /Skip to features/);
        assertNoStore(publicPage);
      }

      for (const extra of [
        { rsc: "1" },
        { rsc: "1", "next-router-state-tree": encodeURIComponent(JSON.stringify(["", { children: ["livestock-dashboard", {}] }])) },
      ]) {
        const rscHeaders = { ...headers, ...extra };
        let path = "/?_rsc=synthetic";
        let rsc;
        for (let attempt = 0; attempt < 4; attempt++) {
          rsc = await server.request(path, { headers: rscHeaders });
          assertNoStore(rsc);
          if (![307, 308].includes(rsc.status)) break;
          const location = new URL(rsc.headers.location, `http://127.0.0.1:${server.port}`);
          assert.equal(location.origin, `http://127.0.0.1:${server.port}`);
          assert.equal(location.pathname, "/", "RSC canonicalization stays on homepage");
          path = location.pathname + location.search;
        }
        assert.equal(rsc.status, 200, "RSC canonicalization terminates");
        assert.match(rsc.headers["content-type"], /text\/x-component/);
        assert.match(rsc.body, /Skip to features/);
        assert.equal(rsc.headers["set-cookie"], undefined);
        assertDenied(await server.request("/livestock-dashboard", { headers: rscHeaders }));
      }
      // Query IPC after requests finish: even swallowed fetch errors count.
      assert.equal(await server.fetchAttempts(), 0, "preview makes no outbound authentication fetch attempts");
    }
  });
}

for (const deployment of ["production", ""]) {
  test(`production HTTP fails closed without provider configuration (${deployment || "NODE_ENV only"})`, { timeout: 30_000 }, async t => {
    const server = await startOfflineServer(t, { VERCEL_ENV: deployment, APP_ORIGIN: productionOrigin });
    for (const cookie of ["", identityCookies]) {
      const headers = { cookie, "x-vercel-env": "preview" };
      assertDenied(await server.request("/?VERCEL_ENV=preview", { headers }));
      assertDenied(await server.request("/auth", { headers }));
      assertDenied(await server.request("/api/chat", { method: "POST", headers: { ...headers, origin: productionOrigin } }));
      const protectedPage = await server.request("/livestock-dashboard", { headers });
      if ([307, 308].includes(protectedPage.status)) {
        assert.equal(protectedPage.headers.location, productionOrigin + "/auth");
        assert.match(protectedPage.headers["cache-control"], /no-store/);
        assertDenied(await server.request("/auth", { headers }));
      } else assertDenied(protectedPage);
    }
    assert.equal(await server.fetchAttempts(), 0, "missing configuration cannot make provider requests");
  });
}

test("HTTP fetch guard counts a real SDK attempt before blocking loopback provider transport", { timeout: 30_000 }, async t => {
  let providerHits = 0;
  const provider = createServer((_request, response) => {
    providerHits++;
    response.writeHead(401, { "Content-Type": "application/json" });
    response.end("{}");
  });
  await new Promise(resolve => provider.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => provider.close(resolve)));
  const server = await startOfflineServer(t, {
    VERCEL_ENV: "production", APP_ORIGIN: productionOrigin,
    SUPABASE_URL: `http://127.0.0.1:${provider.address().port}`, SUPABASE_PUBLISHABLE_KEY: "synthetic",
  });
  const user = { id: "00000000-0000-4000-8000-000000000001" };
  const expires = Math.floor(Date.now() / 1000) + 3600;
  const token = [{ alg: "HS256" }, { sub: user.id, exp: expires }].map(value => Buffer.from(JSON.stringify(value)).toString("base64url")).join(".") + ".c2ln";
  const session = { access_token: token, refresh_token: "synthetic", expires_at: expires, expires_in: 3600, token_type: "bearer", user };
  const cookie = "vetmate-auth=base64-" + Buffer.from(JSON.stringify(session)).toString("base64url");
  const response = await server.request("/livestock-dashboard", { headers: { cookie } });
  assert.equal(response.status, 307, "unverified identity is redirected");
  assert.equal(response.headers.location, productionOrigin + "/auth");
  assertNoStore(response);
  assert.ok(await server.fetchAttempts() > 0, "real SDK fetch was counted before rejection");
  assert.equal(providerHits, 0, "blocked fetch never reached loopback provider");
});
