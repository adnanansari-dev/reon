import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { providerClient } from "@/lib/auth/supabase";
import { appOrigin } from "@/lib/auth/redirects";
import { establishSession, verifierCookie } from "@/lib/auth/session";

export async function GET(request: Request) {
  const url = new URL(request.url);
  try {
    appOrigin(url.origin);
  } catch {
    return new NextResponse("Invalid authentication origin.", {
      status: 400, headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
    });
  }
  const jar = await cookies();
  const proofCookie = verifierCookie(url.origin);
  const verifier = jar.get(proofCookie)?.value;
  jar.delete(proofCookie);
  const code = url.searchParams.get("code");
  let path = "/auth?error=google";
  if (code && verifier) {
    try {
      const client = providerClient(new Map([["vetmate-code-verifier", verifier]]));
      const exchange = await client.auth.exchangeCodeForSession(code);
      const session = exchange.data.session;
      if (exchange.error || !session) throw new Error("Exchange failed.");
      const { data, error } = await client.auth.getUser(session.access_token);
      if (error || !data.user?.email_confirmed_at || !data.user.identities?.some(identity => identity.provider === "google")) {
        throw new Error("Unverified Google identity.");
      }
      // Read the session id only after Supabase has verified this exact token.
      const claims = JSON.parse(Buffer.from(session.access_token.split(".")[1], "base64url").toString());
      await establishSession(data.user.id, String(data.user.user_metadata.full_name ?? ""), claims.session_id);
      path = "/auth";
    } catch {
      // Provider responses, codes and session credentials must stay out of logs.
    }
  }
  const response = new NextResponse(null, { status: 303, headers: { Location: path } });
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
