import "server-only";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { ssrOptions } from "./ssr-policy";
export async function providerClient(writable = true) {
  const jar = await cookies();
  return createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    cookieOptions: { name: "vetmate-auth", ...ssrOptions() },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    cookies: { getAll: () => jar.getAll(), setAll: values => {
      if (!writable) return;
      values.forEach(({ name, value, options }) => jar.set(name, value, { ...options, ...ssrOptions(), domain: undefined, maxAge: options.maxAge === 0 ? 0 : ssrOptions().maxAge }));
    } },
  });
}
export function sessionDatabase() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
}
