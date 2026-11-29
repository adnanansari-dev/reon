import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { authenticationOrigin } from "@/lib/auth/deployment";
import { ssrOptions } from "@/lib/auth/ssr-policy";
export async function proxy(request: NextRequest) {
  const protectedPage = /^\/(onboarding|livestock-dashboard|vet-dashboard)(\/|$)/.test(request.nextUrl.pathname);
  let response = NextResponse.next({ request });
  try {
    const origin = authenticationOrigin();
    if (origin === null) {
      // Ignore all identity cookies. Only the read-only public homepage is
      // available without authentication, including when configuration exists.
      if (request.nextUrl.pathname !== "/" || !["GET", "HEAD"].includes(request.method)) {
        throw new Error("Authentication is disabled for this deployment.");
      }
    } else {
      if (request.method !== "GET" && request.method !== "HEAD" && request.nextUrl.pathname.startsWith("/api/")) {
        if (request.headers.get("origin") !== origin || request.headers.get("sec-fetch-site") === "cross-site") return new NextResponse("Invalid request origin.", { status: 403, headers: { "Cache-Control": "private, no-store" } });
      }
      const present = request.cookies.getAll().some(c => /^vetmate-auth(?:\.|$)/.test(c.name));
      if (protectedPage && !present) response = NextResponse.redirect(new URL("/auth", origin));
      else if (present && request.nextUrl.pathname !== "/auth/logout") {
        const client = createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
          cookieOptions: { name: "vetmate-auth", ...ssrOptions() }, cookies: {
            getAll: () => request.cookies.getAll(),
            setAll: values => {
              values.forEach(({ name,value }) => request.cookies.set(name,value));
              const previous = response.cookies.getAll();
              response = NextResponse.next({ request });
              previous.forEach(c => response.cookies.set(c));
              values.forEach(({ name,value,options }) => response.cookies.set(name,value,{ ...options,...ssrOptions(),domain: undefined, maxAge: options.maxAge === 0 ? 0 : ssrOptions().maxAge }));
            },
          },
        });
        // Refresh validates identity but NEVER touches application idle deadlines.
        const { data, error } = await client.auth.getUser();
        if (protectedPage && (error || !data.user)) {
          const redirect = NextResponse.redirect(new URL("/auth", origin));
          response.cookies.getAll().forEach(c => redirect.cookies.set(c));
          response = redirect;
        }
      }
    }
  } catch {
    response = new NextResponse("Authentication is unavailable.", { status: 503 });
  }
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("CDN-Cache-Control", "no-store");
  response.headers.set("Vercel-CDN-Cache-Control", "no-store");
  return response;
}
export const config = { matcher: ["/","/auth/:path*", "/api/:path*", "/onboarding/:path*", "/livestock-dashboard/:path*", "/vet-dashboard/:path*"] };
