import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import * as jsx from "react/jsx-runtime";
import { loadTypeScript } from "./helpers/load-typescript.mjs";

const { NextRequest, NextResponse } = createRequire(import.meta.url)("next/server");
const origin = "https://vetmate.vercel.app";

function fixture(configuration) {
  const calls = { environment: 0, clients: 0, identity: 0, network: 0, connection: 0 };
  const env = new Proxy({ NODE_ENV: "production", ...configuration }, {
    get(target, key) {
      if (String(key).startsWith("SUPABASE_")) {
        calls.environment++;
        throw new Error("Unexpected provider environment access");
      }
      return target[key];
    },
  });
  const globals = { process: { env }, fetch: () => { calls.network++; throw new Error("Unexpected network request"); } };
  const redirects = loadTypeScript("../../lib/auth/redirects.ts", {}, globals);
  const deployment = loadTypeScript("../../lib/auth/deployment.ts", { "server-only": {}, "./redirects": redirects }, globals);
  const proxy = loadTypeScript("../../proxy.ts", {
    "next/server": { NextResponse }, "@/lib/auth/deployment": deployment,
    "@/lib/auth/ssr-policy": { ssrOptions: () => ({}) },
    "@supabase/ssr": { createServerClient: () => { calls.clients++; throw new Error("Unexpected provider client"); } },
  }, globals);
  const components = [
    "LandingMotion", "navbar/Navbar", "hero/Hero", "features/FeatureMarquee",
    "features/Features", "comparison/Comparison", "insights/AiInsights",
    "farmers/Farmer", "vets/Vets", "how it works/HowItWorks", "security/Security",
    "faq/Faq", "cta/Cta", "footer/Footer",
  ];
  const home = loadTypeScript("../../app/page.tsx", {
    "react/jsx-runtime": jsx,
    "@/lib/auth/deployment": deployment,
    "@/lib/auth/session": {
      currentUser: async () => { calls.identity++; throw new Error("Unexpected identity lookup"); },
      destination: () => { throw new Error("Unexpected private destination"); },
    },
    "next/server": { connection: async () => { calls.connection++; } },
    "next/navigation": { redirect: () => { throw new Error("Unexpected redirect"); } },
    "next/font/local": { default: () => ({ className: "synthetic-font" }) },
    "./landing.css": {},
    ...Object.fromEntries(components.map(name => ["@/components/" + name, { default: () => jsx.jsx("section", { children: name }) }])),
  }, globals);
  return { ...proxy, Home: home.default, calls };
}

function assertNoStore(response) {
  assert.match(response.headers.get("cache-control"), /private.*no-store/);
  assert.equal(response.headers.get("cdn-cache-control"), "no-store");
  assert.equal(response.headers.get("vercel-cdn-cache-control"), "no-store");
}

for (const [name, configuration] of [
  ["missing origin and provider configuration", { VERCEL_ENV: "preview" }],
  ["unapproved configured origin", { VERCEL_ENV: "preview", APP_ORIGIN: "https://unapproved.invalid" }],
  ["otherwise approved origin", { VERCEL_ENV: "preview", APP_ORIGIN: origin }],
]) {
  test(`disabled preview renders the homepage with ${name}, ignoring identity cookies`, async () => {
    const f = fixture(configuration);
    assert.ok(f.config.matcher.includes("/"));
    for (const cookie of ["", "vetmate-auth=synthetic; vetmate-auth.0=synthetic; vetmate-session=synthetic; sb-synthetic-auth-token=synthetic"]) {
      for (const method of ["GET", "HEAD"]) {
        const response = await f.proxy(new NextRequest("https://preview.invalid/", {
          method, headers: { cookie, "x-forwarded-host": "untrusted.invalid", origin: "https://untrusted.invalid" },
        }));
        assert.equal(response.status, 200);
        assert.equal(response.headers.get("x-middleware-next"), "1");
        assert.equal(response.headers.get("location"), null);
        assert.equal(response.cookies.getAll().length, 0);
        assertNoStore(response);
      }
      // Invoke the real server component, rather than merely asserting that the
      // proxy passed. Presentation components are stubs; HTTP tests render them.
      const html = renderToStaticMarkup(await f.Home());
      assert.match(html, /<main/);
      assert.match(html, /Skip to features/);
      assert.match(html, /hero\/Hero/);
    }
    assert.deepEqual(f.calls, { environment: 0, clients: 0, identity: 0, network: 0, connection: 2 });
  });
}

test("disabled preview denies protected pages, auth endpoints, APIs and homepage mutations before auth work", async () => {
  const f = fixture({ VERCEL_ENV: "preview" });
  for (const path of ["/onboarding", "/onboarding/details", "/livestock-dashboard", "/vet-dashboard", "/auth", "/auth/callback?code=synthetic", "/auth/logout", "/api/auth/google/challenge", "/api/auth/google/verify", "/api/chat", "/"]) {
    for (const method of ["GET", "HEAD", "POST"]) {
      if (path === "/" && method !== "POST") continue;
      const response = await f.proxy(new NextRequest("https://preview.invalid" + path, {
        method, headers: { cookie: "vetmate-auth=synthetic; vetmate-session=synthetic" },
      }));
      assert.equal(response.status, 503);
      assert.equal(response.headers.get("x-middleware-next"), null);
      assert.equal(response.headers.get("location"), null);
      assertNoStore(response);
    }
  }
  assert.deepEqual(f.calls, { environment: 0, clients: 0, identity: 0, network: 0, connection: 0 });
});

test("misconfigured production and unknown deployments fail closed at proxy and homepage", async () => {
  for (const configuration of [
    { VERCEL_ENV: "production" },
    { VERCEL_ENV: "production", APP_ORIGIN: "https://unapproved.invalid" },
    { APP_ORIGIN: "http://localhost:3000" },
    { VERCEL_ENV: "unknown", APP_ORIGIN: origin },
  ]) {
    const f = fixture(configuration);
    for (const path of ["/", "/auth", "/livestock-dashboard", "/api/chat"]) {
      const response = await f.proxy(new NextRequest(origin + path));
      assert.equal(response.status, 503);
      assertNoStore(response);
    }
    await assert.rejects(f.Home());
    assert.deepEqual(f.calls, { environment: 0, clients: 0, identity: 0, network: 0, connection: 1 });
  }
});
