import assert from "node:assert/strict";
import test from "node:test";
import { createServerClient } from "@supabase/ssr";
import { createRequire } from "node:module";
import { boundedJson, BodyLimitError } from "../lib/auth/request-body.ts";
import { loadTypeScript } from "./helpers/load-typescript.mjs";
import * as deployment from "./helpers/auth-deployment.mjs";
import * as policy from "../lib/auth/ssr-policy.ts";
const { NextRequest, NextResponse } = createRequire(import.meta.url)("next/server");

test("body limits reject length headers, streamed overflow and multibyte overflow before parsing", async () => {
  for (const request of [
    new Request("http://local", { method: "POST", body: "{}", headers: { "content-length": "99999" } }),
    new Request("http://local", { method: "POST", body: '"' + "x".repeat(99) + '"' }),
    new Request("http://local", { method: "POST", body: '"' + "é".repeat(20) + '"' }),
  ]) await assert.rejects(boundedJson(request,32), BodyLimitError);
  assert.deepEqual(await boundedJson(new Request("http://local", { method: "POST", body: '{"ok":true}' }),32), { ok:true });
});

test("AI authorization denial never parses body, reserves quota or calls a provider", async () => {
  for (const user of [null, {completed_at:null}, {completed_at:"date",requested_role:"vet"}]) {
    const route = loadTypeScript("../../app/api/chat/route.ts", {
      "next/server": { NextResponse }, "@/lib/auth/session": { currentUser: async () => user },
      "@/lib/auth/supabase": { sessionDatabase: () => { throw new Error("must not run"); } },
      "@/lib/auth/request-body": { boundedJson: () => { throw new Error("must not parse"); }, BodyLimitError },
    });
    assert.equal((await route.POST(new Request("http://local"))).status,user ? 403 : 401);
  }
});

test("actual SSR SDK refreshes expired homepage credentials and persists rotated cookies without policy activity", async () => {
  process.env.NODE_ENV="production"; process.env.VERCEL_ENV="production"; process.env.APP_ORIGIN="https://vetmate.vercel.app";
  const user={id:"00000000-0000-4000-8000-000000000001"};
  const jwt=exp => [{alg:"HS256",typ:"JWT"},{sub:user.id,exp}].map(x=>Buffer.from(JSON.stringify(x)).toString("base64url")).join(".")+".c2ln";
  const nextToken=jwt(Math.floor(Date.now()/1000)+3600);
  const session={ access_token:jwt(1),refresh_token:"old-synthetic",expires_at:1,token_type:"bearer",user };
  let refreshes=0;
  const { proxy }=loadTypeScript("../../proxy.ts",{
    "next/server":{NextResponse},"@/lib/auth/deployment":deployment,"@/lib/auth/ssr-policy":policy,
    "@supabase/ssr": {createServerClient: (_url,_key,options)=>createServerClient("https://synthetic.supabase.co","synthetic",{...options,global:{fetch:async url=>{
      const refresh=String(url).includes("/token"); if(refresh)refreshes++;
      return new Response(JSON.stringify(refresh?{access_token:nextToken,refresh_token:"rotated-synthetic",expires_in:3600,token_type:"bearer",user}:user),{headers:{"content-type":"application/json"}});
    }}})},
  });
  const response=await proxy(new NextRequest("https://vetmate.vercel.app/",{headers:{cookie:"vetmate-auth=base64-"+Buffer.from(JSON.stringify(session)).toString("base64url")}}));
  assert.equal(refreshes,1); assert.ok(response.cookies.getAll().some(c=>c.name.startsWith("vetmate-auth")&&c.maxAge>0));
  assert.match(response.headers.get("cache-control"),/private.*no-store/);
});

test("actual SDK local logout removes storage on provider failure; direct provider revocation preserves retry credentials", async () => {
  const user={id:"00000000-0000-4000-8000-000000000001"};
  const token=[{alg:"HS256"},{sub:user.id,exp:Math.floor(Date.now()/1000)+3600}].map(x=>Buffer.from(JSON.stringify(x)).toString("base64url")).join(".")+".c2ln";
  for(const direct of [false,true]) {
    const jar=new Map();
    const client=createServerClient("https://synthetic.supabase.co","synthetic",{
      global:{fetch:async url=>new Response(JSON.stringify(String(url).includes("/logout")?{message:"synthetic failure"}:user),{status:String(url).includes("/logout")?500:200,headers:{"content-type":"application/json"}})},
      cookies:{getAll:()=>[...jar].map(([name,value])=>({name,value})),setAll:values=>values.forEach(c=>c.options.maxAge===0?jar.delete(c.name):jar.set(c.name,c.value))},
    });
    await client.auth.setSession({access_token:token,refresh_token:"synthetic"});
    const result=direct?await client.auth.admin.signOut(token,"local"):await client.auth.signOut({scope:"local"});
    assert.ok(result.error); assert.equal(jar.size>0,direct);
  }
});
