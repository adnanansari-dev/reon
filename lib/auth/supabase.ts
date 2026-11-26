import "server-only";
import { createClient } from "@supabase/supabase-js";

export function providerClient(storage?: Map<string, string>) {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    auth: {
      flowType: "pkce", storageKey: "vetmate", autoRefreshToken: false,
      detectSessionInUrl: false, persistSession: !!storage,
      storage: storage && {
        getItem: key => storage.get(key) ?? null,
        setItem: (key, value) => { storage.set(key, value); },
        removeItem: key => { storage.delete(key); },
      },
    },
  });
}

// Used only behind server-side identity checks; never export to a client component.
export function sessionDatabase() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
