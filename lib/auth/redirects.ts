import type { SupabaseClient } from "@supabase/supabase-js";

// Destination policy used by the server-side Supabase operations below.
const productionOrigin = "https://vetmate.vercel.app";
const localPorts = new Set(["3000", "3001"]);

function canonicalOrigin(raw: string | null | undefined) {
  if (!raw) throw new Error("Missing authentication origin.");
  const url = new URL(raw);
  // Reject credentials, paths, queries, fragments and noncanonical spellings.
  if (raw !== url.origin && raw !== url.origin + "/") {
    throw new Error("Invalid authentication origin.");
  }
  return url;
}

function isLocal(url: URL) {
  return url.protocol === "http:" && url.hostname === "localhost" && localPorts.has(url.port);
}

export function appOrigin(requestOrigin?: string | null) {
  const configured = canonicalOrigin(process.env.APP_ORIGIN);
  const deployment = process.env.VERCEL_ENV;
  if (deployment && deployment !== "development" && deployment !== "production") {
    throw new Error("Authentication is not configured for this deployment.");
  }
  const production = deployment === "production" || process.env.NODE_ENV === "production";
  if (production ? configured.origin !== productionOrigin : !isLocal(configured)) {
    throw new Error("Authentication origin does not match this environment.");
  }
  if (requestOrigin === undefined) return configured.origin;
  const incoming = canonicalOrigin(requestOrigin);
  if (incoming.origin === configured.origin || (!production && isLocal(incoming))) {
    return incoming.origin;
  }
  throw new Error("Unrecognized authentication origin.");
}

export function requestOrigin(request: Request) {
  const url = new URL(request.url);
  const origin = appOrigin(request.headers.get("origin"));
  if (url.origin !== origin || request.headers.get("sec-fetch-site") === "cross-site") {
    throw new Error("Invalid sign-in origin.");
  }
  return origin;
}

export type AuthFlow = "google" | "verification" | "recovery";

// Email templates return to the auth screen for the corresponding OTP flow.
// Codes, personal information and user-provided return URLs are never included.
export function authReturnUrl(flow: AuthFlow, requestOrigin: string | null) {
  const origin = appOrigin(requestOrigin);
  switch (flow) {
    case "google": return origin + "/auth/callback";
    case "verification": return origin + "/auth?flow=verification";
    case "recovery": return origin + "/auth?flow=recovery";
    default: throw new Error("Unknown authentication flow.");
  }
}

export function startGoogle(client: SupabaseClient, origin: string | null) {
  return client.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: authReturnUrl("google", origin), skipBrowserRedirect: true },
  });
}

// Supabase returns an authorization URL. Check it before redirecting the browser:
// a stale or incorrect provider URL must never silently switch environments.
export function validateGoogleAuthorizationUrl(raw: string, origin: string, providerUrl: string) {
  const target = new URL(raw);
  const provider = new URL(providerUrl);
  if (provider.protocol !== "https:" || target.origin !== provider.origin ||
      target.pathname !== "/auth/v1/authorize" || target.username || target.password || target.hash ||
      target.searchParams.get("provider") !== "google" ||
      target.searchParams.get("redirect_to") !== authReturnUrl("google", origin) ||
      !target.searchParams.get("code_challenge") ||
      target.searchParams.get("code_challenge_method") !== "s256") {
    throw new Error("Invalid Google authorization destination.");
  }
  return raw;
}

// Server-side entry points for the upcoming email screens. Use the actual
// request Origin header, never a redirect URL supplied by a form.
export function registerWithEmail(client: SupabaseClient, origin: string | null, email: string, password: string) {
  return client.auth.signUp({
    email, password, options: { emailRedirectTo: authReturnUrl("verification", origin) },
  });
}

export function resendVerification(client: SupabaseClient, origin: string | null, email: string) {
  return client.auth.resend({
    type: "signup", email, options: { emailRedirectTo: authReturnUrl("verification", origin) },
  });
}

export function requestPasswordRecovery(client: SupabaseClient, origin: string | null, email: string) {
  return client.auth.resetPasswordForEmail(email, { redirectTo: authReturnUrl("recovery", origin) });
}
