import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { loadTypeScript } from "./helpers/load-typescript.mjs";
import * as policy from "../lib/auth/gis-policy.ts";
import * as redirects from "../lib/auth/redirects.ts";
import * as sessionPolicy from "../lib/auth/ssr-policy.ts";
import * as bodies from "../lib/auth/request-body.ts";
const { NextResponse }=createRequire(import.meta.url)("next/server");
const sid="00000000-0000-4000-8000-000000000002";
const token="e30."+Buffer.from(JSON.stringify({session_id:sid})).toString("base64url")+".c2ln";
test("GIS cutover retains nonce exchange, verified identity and session registration ordering",async()=>{
 process.env.NODE_ENV="development";process.env.VERCEL_ENV="development";process.env.APP_ORIGIN="http://localhost:3000";
 for(const accepted of [false,true]){
  const calls=[];
  const route=loadTypeScript("../../app/api/auth/google/verify/route.ts",{
   "next/server":{NextResponse},"next/headers":{cookies:async()=>({get:name=>({value:name.includes("csrf")?"csrf":"nonce"}),delete:()=>{}})},
   "@/lib/auth/gis":{consumeChallenge:async()=>calls.push("consume")},"@/lib/auth/gis-policy":policy,"@/lib/auth/redirects":redirects,
   "@/lib/auth/request-body":bodies,"@/lib/auth/ssr-policy":sessionPolicy,
   "@/lib/auth/session":{establishSession:async(_id,_name,id)=>{assert.equal(id,sid);calls.push("register");}},
   "@/lib/auth/supabase":{providerClient:async()=>({auth:{signInWithIdToken:async args=>{assert.equal(args.nonce,"nonce");calls.push("exchange");return {error:!accepted,data:{session:{access_token:token}}};},getUser:async()=>{calls.push("verify");return {data:{user:{id:"user",email_confirmed_at:"date",identities:[{provider:"google"}],user_metadata:{}}}};}}})},
  });
  const response=await route.POST(new Request("http://localhost:3000/api/auth/google/verify",{method:"POST",headers:{origin:"http://localhost:3000","x-vetmate-csrf":"csrf"},body:JSON.stringify({credential:"a.b.c"})}));
  assert.equal(response.status,accepted?200:400);
  assert.deepEqual(calls,accepted?["consume","exchange","verify","register"]:["consume","exchange"]);
 }
});
test("PKCE callback does not register a rejected code and verifies exchanged identity before registration",async()=>{
 for(const accepted of [false,true]){
  const calls=[];
  const route=loadTypeScript("../../app/auth/callback/route.ts",{
   "next/server":{NextResponse},"@/lib/auth/redirects":redirects,"@/lib/auth/ssr-policy":sessionPolicy,
   "@/lib/auth/session":{establishSession:async()=>calls.push("register")},
   "@/lib/auth/supabase":{providerClient:async()=>({auth:{exchangeCodeForSession:async code=>{assert.equal(code,"synthetic-code");return {error:!accepted,data:{session:{access_token:token}}};},getUser:async()=>{calls.push("verify");return {data:{user:{id:"user",email_confirmed_at:"date",identities:[{provider:"google"}],user_metadata:{}}}};}}})},
  });
  const response=await route.GET(new Request("http://localhost:3000/auth/callback?code=synthetic-code"));
  assert.equal(response.headers.get("location"),accepted?"/auth":"/auth?error=google");
  assert.deepEqual(calls,accepted?["verify","register"]:[]);
 }
});
