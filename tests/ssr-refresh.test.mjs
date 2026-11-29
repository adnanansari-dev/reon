import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { loadTypeScript } from "./helpers/load-typescript.mjs";
import * as deployment from "./helpers/auth-deployment.mjs";
import * as policy from "../lib/auth/ssr-policy.ts";
const { NextRequest, NextResponse } = createRequire(import.meta.url)("next/server");

test("proxy propagates refresh chunks into request and response, removes stale chunks, and never records activity", async () => {
  process.env.APP_ORIGIN = "https://vetmate.vercel.app";
  process.env.NODE_ENV = "production";
  process.env.VERCEL_ENV = "production";
  let providerCalls = 0;
  const { proxy } = loadTypeScript("../../proxy.ts", {
    "next/server": { NextResponse }, "@/lib/auth/deployment": deployment,
    "@/lib/auth/ssr-policy": policy,
    "@supabase/ssr": { createServerClient: (_url,_key,options) => ({ auth: { getUser: async () => {
      providerCalls++;
      options.cookies.setAll([
        { name: "vetmate-auth.0", value: "new-chunk", options: { maxAge: 400 * 86400 } },
        { name: "vetmate-auth.1", value: "", options: { maxAge: 0 } },
      ]);
      return { data: { user: { id: "synthetic" } } };
    } } }) },
  });
  const request = new NextRequest("https://vetmate.vercel.app/", { headers: { cookie: "vetmate-auth.0=old; vetmate-auth.1=stale" } });
  const response = await proxy(request);
  assert.equal(providerCalls, 1);
  assert.equal(request.cookies.get("vetmate-auth.0").value, "new-chunk");
  const cookies = response.cookies.getAll();
  assert.equal(cookies.find(c => c.name.endsWith(".1")).maxAge, 0);
  assert.equal(cookies.find(c => c.name.endsWith(".0")).maxAge, 90 * 86400);
  assert.ok(cookies.every(c => c.httpOnly && c.secure && c.sameSite === "lax" && !c.domain));
  assert.match(response.headers.get("cache-control"), /private.*no-store/);
  assert.equal(response.headers.get("cdn-cache-control"), "no-store");
  // No privileged database dependency is supplied: refresh cannot authorize or
  // advance idle deadlines accidentally.
});

test("unsafe API mutation origins are denied before any provider or paid service call", async () => {
  const { proxy } = loadTypeScript("../../proxy.ts", {
    "next/server": { NextResponse }, "@/lib/auth/deployment": deployment,
    "@/lib/auth/ssr-policy": policy,
    "@supabase/ssr": { createServerClient: () => { throw new Error("must not run"); } },
  });
  const response = await proxy(new NextRequest("https://vetmate.vercel.app/api/chat", {
    method: "POST", headers: { origin: "https://attacker.invalid" },
  }));
  assert.equal(response.status, 403);
});
