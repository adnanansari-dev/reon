import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import * as deployment from "./helpers/auth-deployment.mjs";
import { loadTypeScript } from "./helpers/load-typescript.mjs";

const { NextRequest, NextResponse } = createRequire(import.meta.url)("next/server");
const { proxy } = loadTypeScript("../../proxy.ts", {
  "next/server": { NextResponse }, "@/lib/auth/deployment": deployment, "@/lib/auth/ssr-policy": { ssrOptions: () => ({}) }, "@supabase/ssr": { createServerClient: () => { throw new Error("unexpected provider call"); } },
});

test("anonymous protected routes use a trusted absolute auth redirect in each environment", async () => {
  for (const origin of ["http://localhost:3000", "http://localhost:3001", "https://vetmate.vercel.app"]) {
    process.env.NODE_ENV = origin.startsWith("https:") ? "production" : "development";
    process.env.VERCEL_ENV = process.env.NODE_ENV;
    process.env.APP_ORIGIN = origin;
    for (const path of ["/onboarding", "/livestock-dashboard", "/vet-dashboard"]) {
      const response = await proxy(new NextRequest("https://attacker.invalid" + path + "?next=https://attacker.invalid", {
        headers: { host: "attacker.invalid", "x-forwarded-host": "attacker.invalid" },
      }));
      assert.equal(response.status, 307);
      assert.equal(response.headers.get("location"), origin + "/auth");
      assert.match(response.headers.get("cache-control"), /no-store/);
    }
  }
});

test("invalid origin configuration fails closed; a cookie still requires page-level authorization", async () => {
  process.env.NODE_ENV = "production";
  process.env.VERCEL_ENV = "production";
  process.env.APP_ORIGIN = "https://attacker.invalid";
  const response = await proxy(new NextRequest("https://vetmate.vercel.app/onboarding"));
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("location"), null);
  const passthrough = await proxy(new NextRequest("https://vetmate.vercel.app/onboarding", {
    headers: { cookie: "vetmate-session=synthetic-invalid" },
  }));
  assert.equal(passthrough.status, 503);
});
