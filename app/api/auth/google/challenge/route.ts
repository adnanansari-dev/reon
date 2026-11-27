import { NextResponse } from "next/server";
import { ChallengeLimitError, issueChallenge } from "@/lib/auth/gis";
import { challengeCookie, csrfCookie } from "@/lib/auth/gis-policy";
import { requestOrigin } from "@/lib/auth/redirects";
import { cookieOptions } from "@/lib/auth/session";

export async function POST(request: Request) {
  let origin: string;
  try { origin = requestOrigin(request); }
  catch {
    return NextResponse.json({ error: "Invalid sign-in request." }, {
      status: 400, headers: { "Cache-Control": "no-store" },
    });
  }
  try {
    const clientId = process.env.AUTH_GOOGLE_ID;
    if (!clientId || !process.env.SUPABASE_SECRET_KEY) throw new Error("Setup incomplete.");
    const { nonce, csrf, hashedNonce } = await issueChallenge(origin);
    const response = NextResponse.json({ clientId, nonce: hashedNonce, csrf }, {
      headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
    });
    response.cookies.set(challengeCookie(origin), nonce, { ...cookieOptions(), maxAge: 300 });
    response.cookies.set(csrfCookie(origin), csrf, { ...cookieOptions(), maxAge: 300 });
    return response;
  } catch (error) {
    if (error instanceof ChallengeLimitError) {
      return NextResponse.json({ error: "Too many sign-in attempts. Please wait and try again." }, {
        status: 429, headers: { "Cache-Control": "no-store", "Retry-After": String(error.retryAfter) },
      });
    }
    return NextResponse.json({ error: "Google sign-in is unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
