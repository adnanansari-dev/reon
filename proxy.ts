import { NextResponse, type NextRequest } from "next/server";

// Protected pages validate the opaque cookie against PostgreSQL. Reject missing
// cookies early; static assets and the OAuth callback stay publicly reachable.
export function proxy(request: NextRequest) {
  if (!request.cookies.has("vetmate-session")) {
    return new NextResponse(null, { status: 307, headers: { Location: "/auth", "Cache-Control": "no-store" } });
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/onboarding/:path*", "/livestock-dashboard/:path*", "/vet-dashboard/:path*"],
};
