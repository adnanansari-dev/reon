import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sessionDatabase } from "./supabase";
import { appOrigin } from "./redirects";

const cookieName = "vetmate-session";
// Cookies are shared across ports on localhost. Keep concurrent sign-ins apart.
export const verifierCookie = (origin: string) =>
  "vetmate-google-proof-" + (new URL(origin).port || "production");
export const cookieOptions = () => ({
  httpOnly: true, secure: appOrigin().startsWith("https:"), sameSite: "lax" as const, path: "/",
});
const digest = (token: string) => createHash("sha256").update(token).digest("hex");

interface Viewer {
  user_id: string;
  email: string;
  full_name: string;
  contact_phone: string | null;
  personal_info_saved: boolean;
  requested_role: "livestock_keeper" | "vet" | null;
  completed_at: string | null;
}

export const currentUser = cache(async (): Promise<Viewer | null> => {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const { data, error } = await sessionDatabase().rpc("vetmate_current_user", { p_hash: digest(token) }).maybeSingle<Viewer>();
  if (error) throw new Error("Account service unavailable.");
  return data;
});

export function destination(user: Viewer) {
  if (!user.completed_at) return "/onboarding";
  return user.requested_role === "vet" ? "/vet-dashboard" : "/livestock-dashboard";
}

export async function requirePage(path: string) {
  const user = await currentUser();
  if (!user) redirect("/auth");
  const allowed = destination(user);
  if (allowed !== path) redirect(allowed);
  return user;
}

export async function establishSession(userId: string, name: string, providerSessionId: string) {
  const db = sessionDatabase();
  const profile = await db.from("vetmate_profiles").upsert({
    user_id: userId, full_name: name.slice(0, 120),
  }, { onConflict: "user_id", ignoreDuplicates: true });
  if (profile.error) throw new Error("Profile unavailable.");
  const token = randomBytes(32).toString("hex");
  const session = await db.from("vetmate_sessions").insert({
    token_hash: digest(token), user_id: userId, provider_session_id: providerSessionId,
  });
  if (session.error) throw new Error("Session unavailable.");
  (await cookies()).set(cookieName, token, { ...cookieOptions(), maxAge: 90 * 86400 });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (token) {
    const { error } = await sessionDatabase().from("vetmate_sessions").delete().eq("token_hash", digest(token));
    if (error) throw new Error("Could not sign out. Please retry.");
  }
  jar.delete(cookieName);
}
