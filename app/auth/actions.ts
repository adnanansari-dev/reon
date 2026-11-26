"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { providerClient } from "@/lib/auth/supabase";
import { appOrigin, startGoogle, validateGoogleAuthorizationUrl } from "@/lib/auth/redirects";
import { cookieOptions, endSession, verifierCookie } from "@/lib/auth/session";

export async function continueWithGoogle() {
  let target: string;
  try {
    if (!process.env.SUPABASE_SECRET_KEY) throw new Error("Setup incomplete.");
    const storage = new Map<string, string>();
    const origin = appOrigin((await headers()).get("origin"));
    const { data, error } = await startGoogle(providerClient(storage), origin);
    const verifier = storage.get("vetmate-code-verifier");
    if (error || !data.url || !verifier) throw new Error("Sign-in unavailable.");
    (await cookies()).set(verifierCookie(origin), verifier, { ...cookieOptions(), maxAge: 600 });
    target = validateGoogleAuthorizationUrl(data.url, origin, process.env.SUPABASE_URL!);
  } catch {
    redirect("/auth?error=google");
  }
  redirect(target);
}

export async function logout() {
  await endSession();
  redirect("/auth");
}
