import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "@supabase/supabase-js";
import { appOrigin, authReturnUrl, startGoogle, validateGoogleAuthorizationUrl, registerWithEmail, resendVerification, requestPasswordRecovery } from "../lib/auth/redirects.ts";

const local = port => `http://localhost:${port}`;
const production = "https://vetmate.vercel.app";

test("Supabase receives the active environment for Google, confirmation, resend and recovery", async () => {
  // Run in the test process only. The transport records destinations and never sends email.
  for (const origin of [local(3001), local(3000), production]) {
    process.env.NODE_ENV = origin === production ? "production" : "development";
    process.env.VERCEL_ENV = process.env.NODE_ENV;
    process.env.APP_ORIGIN = origin === production ? production : local(3001);
    const requests = [];
    const client = createClient("https://provider.invalid", "test-publishable-key", {
      auth: { flowType: "pkce", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: async input => {
        requests.push(new URL(input.toString()));
        return Response.json({});
      } },
    });
    const google = await startGoogle(client, origin);
    assert.equal(new URL(google.data.url).searchParams.get("redirect_to"), origin + "/auth/callback");
    assert.equal(validateGoogleAuthorizationUrl(google.data.url, origin, "https://provider.invalid"), google.data.url);
    const email = "tester@example.invalid";
    await registerWithEmail(client, origin, email, "synthetic-test-password");
    await resendVerification(client, origin, email);
    await requestPasswordRecovery(client, origin, email);
    assert.deepEqual(requests.map(url => [url.pathname, url.searchParams.get("redirect_to")]), [
      ["/auth/v1/signup", origin + "/auth?flow=verification"],
      ["/auth/v1/resend", origin + "/auth?flow=verification"],
      ["/auth/v1/recover", origin + "/auth?flow=recovery"],
    ]);
  }
});

test("Google authorization rejects a changed callback, provider, or PKCE challenge", async () => {
  process.env.NODE_ENV = "development";
  process.env.VERCEL_ENV = "development";
  process.env.APP_ORIGIN = local(3001);
  const client = createClient("https://provider.invalid", "test-publishable-key", {
    auth: { flowType: "pkce", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data } = await startGoogle(client, local(3001));
  const valid = new URL(data.url);
  for (const [field, value] of [
    ["redirect_to", production + "/api/auth/callback/google"],
    ["provider", "github"],
    ["code_challenge", ""],
    ["code_challenge_method", "plain"],
  ]) {
    const tampered = new URL(valid);
    tampered.searchParams.set(field, value);
    assert.throws(() => validateGoogleAuthorizationUrl(tampered.href, local(3001), "https://provider.invalid"));
  }
  assert.throws(() => validateGoogleAuthorizationUrl(valid.href, local(3001), "https://another-provider.invalid"));
});

test("invalid configuration, untrusted origins and unknown flows fail closed", () => {
  process.env.NODE_ENV = "production";
  process.env.VERCEL_ENV = "production";
  process.env.APP_ORIGIN = production;
  for (const origin of [null, "", local(3000), "https://example.invalid", production + ":123", production + "/path", production + "?next=here", "//example.invalid"]) {
    assert.throws(() => authReturnUrl("google", origin));
  }
  assert.throws(() => authReturnUrl("unknown", production));
  process.env.APP_ORIGIN = local(3001);
  assert.throws(() => appOrigin());
  process.env.NODE_ENV = "development";
  process.env.VERCEL_ENV = "development";
  assert.throws(() => appOrigin(production));
  assert.throws(() => appOrigin(local(3002)));
  delete process.env.APP_ORIGIN;
  assert.throws(() => appOrigin());
  process.env.VERCEL_ENV = "preview";
  process.env.APP_ORIGIN = production;
  assert.throws(() => appOrigin());
});
