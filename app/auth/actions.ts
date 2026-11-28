"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { providerClient } from "@/lib/auth/supabase";
import { appOrigin, startGoogle, validateGoogleAuthorizationUrl } from "@/lib/auth/redirects";
import { endSession } from "@/lib/auth/session";

export async function continueWithGoogle() {
  let target: string;
  try {
    if (!process.env.SUPABASE_SECRET_KEY) throw new Error("Setup incomplete.");
    const origin = appOrigin((await headers()).get("origin"));
    const { data, error } = await startGoogle(await providerClient(), origin);
    if (error || !data.url) throw new Error("Sign-in unavailable.");
    target = validateGoogleAuthorizationUrl(data.url, origin, process.env.SUPABASE_URL!);
  } catch {
    redirect("/auth?error=google");
  }
  redirect(target);
}

export async function logout() {
  const status = await endSession();
  redirect("/auth/logout?status=" + status + "&scope=local");
}

export async function logoutEverywhere() { const status = await endSession(true); redirect("/auth/logout?status=" + status + "&scope=global"); }
