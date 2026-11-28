import { verifiedSessionId } from "@/lib/auth/ssr-policy";
import { NextResponse } from "next/server";
import { providerClient } from "@/lib/auth/supabase";
import { appOrigin } from "@/lib/auth/redirects";
import { establishSession } from "@/lib/auth/session";

export async function GET(request: Request) {
  const url = new URL(request.url);
  try {
    appOrigin(url.origin);
  } catch {
    return new NextResponse("Invalid authentication origin.", {
      status: 400, headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
    });
  }
  const code = url.searchParams.get("code");
  let path = "/auth?error=google";
  if (code) {
    try {
      const client = await providerClient();
      const exchange = await client.auth.exchangeCodeForSession(code);
      const session = exchange.data.session;
      if (exchange.error || !session) throw new Error("Exchange failed.");
      const { data, error } = await client.auth.getUser(session.access_token);
      if (error || !data.user?.email_confirmed_at || !data.user.identities?.some(identity => identity.provider === "google")) {
        throw new Error("Unverified Google identity.");
      }
      // Read the session id only after Supabase has verified this exact token.
      await establishSession(data.user.id, String(data.user.user_metadata.full_name ?? ""), verifiedSessionId(session.access_token));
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
