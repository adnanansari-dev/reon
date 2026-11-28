import { boundedJson, BodyLimitError } from "@/lib/auth/request-body";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { consumeChallenge } from "@/lib/auth/gis";
import { challengeCookie, csrfCookie, equalTokens } from "@/lib/auth/gis-policy";
import { requestOrigin } from "@/lib/auth/redirects";
import { providerClient } from "@/lib/auth/supabase";
import { verifiedSessionId } from "@/lib/auth/ssr-policy";
import { establishSession } from "@/lib/auth/session";

export async function POST(request: Request) {
  let origin: string;
  try { origin = requestOrigin(request); }
  catch { return NextResponse.json({ error: "Invalid sign-in request." }, { status: 403 }); }
  const jar = await cookies();
  const nonce = jar.get(challengeCookie(origin))?.value;
  const csrf = jar.get(csrfCookie(origin))?.value;
  jar.delete(challengeCookie(origin));
  jar.delete(csrfCookie(origin));
  try {
    const body: unknown = await boundedJson(request, 16_384);
    if (!body || typeof body !== "object") throw new Error("Invalid body.");
    const { credential } = body as { credential?: unknown };
    const suppliedCsrf = request.headers.get("x-vetmate-csrf") ?? "";
    if (!nonce || !csrf || !equalTokens(csrf, suppliedCsrf) ||
        typeof credential !== "string" || credential.length > 12_000 ||
        credential.split(".").length !== 3) throw new Error("Invalid credential.");
    await consumeChallenge(nonce, csrf, origin);
    const client = await providerClient();
    const result = await client.auth.signInWithIdToken({ provider: "google", token: credential, nonce });
    const session = result.data.session;
    if (result.error || !session) throw new Error("Token rejected.");
    const { data, error } = await client.auth.getUser(session.access_token);
    if (error || !data.user?.email_confirmed_at ||
        !data.user.identities?.some(identity => identity.provider === "google")) throw new Error("Identity rejected.");
    await establishSession(data.user.id, String(data.user.user_metadata.full_name ?? ""), verifiedSessionId(session.access_token));
    return NextResponse.json({ destination: "/auth" }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof BodyLimitError) return NextResponse.json({ error: "Request too large." }, { status: 413 });
    return NextResponse.json({ error: "Google sign-in could not finish. Please try again." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
}
