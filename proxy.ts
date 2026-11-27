import { NextResponse, type NextRequest } from "next/server";
import { appOrigin } from "@/lib/auth/redirects";

// Protected pages validate the opaque cookie against PostgreSQL. Reject missing
// cookies early; static assets and the OAuth callback stay publicly reachable.
export function proxy(request: NextRequest) {
  if (!request.cookies.has("vetmate-session")) {
    // Use the configured, validated origin rather than trusting Host or forwarded
    // headers. Misconfigured deployments fail closed without leaking a redirect.
    try {
      const response = NextResponse.redirect(new URL("/auth", appOrigin()));
      response.headers.set("Cache-Control", "no-store");
      return response;
    } catch {
      return new NextResponse("Authentication is unavailable.", {
        status: 503, headers: { "Cache-Control": "no-store" },
      });
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/onboarding/:path*", "/livestock-dashboard/:path*", "/vet-dashboard/:path*"],
};
