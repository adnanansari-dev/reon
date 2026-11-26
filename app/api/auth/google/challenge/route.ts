import { NextResponse } from "next/server";
import { issueChallenge } from "@/lib/auth/gis";
import { challengeCookie, csrfCookie } from "@/lib/auth/gis-policy";
import { requestOrigin } from "@/lib/auth/redirects";
import { cookieOptions } from "@/lib/auth/session";

export async function POST(request: Request) {
  try {
    const origin = requestOrigin(request);
    const clientId = process.env.AUTH_GOOGLE_ID;
    if (!clientId || !process.env.SUPABASE_SECRET_KEY) throw new Error("Setup incomplete.");
    const { nonce, csrf, hashedNonce } = await issueChallenge(origin);
    const response = NextResponse.json({ clientId, nonce: hashedNonce, csrf }, {
      headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
    });
    response.cookies.set(challengeCookie(origin), nonce, { ...cookieOptions(), maxAge: 300 });
    response.cookies.set(csrfCookie(origin), csrf, { ...cookieOptions(), maxAge: 300 });
    return response;
  } catch {
    return NextResponse.json({ error: "Google sign-in is unavailable." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
}
