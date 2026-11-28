import "server-only";
import { verifiedSessionId } from "./ssr-policy";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { providerClient, sessionDatabase } from "./supabase";
import { appOrigin } from "./redirects";

export const cookieOptions = () => ({ httpOnly: true, secure: appOrigin().startsWith("https:"), sameSite: "lax" as const, path: "/" });
export async function verifiedIdentity(writable = true) {
  const client = await providerClient(writable);
  const { data: stored } = await client.auth.getSession();
  const token = stored.session?.access_token;
  if (!token) return null;
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user?.email_confirmed_at) return null;
  return { client, user: data.user, sessionId: verifiedSessionId(token) };
}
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
  const identity = await verifiedIdentity(false);
  if (!identity) return null;
  const { data, error } = await sessionDatabase().rpc("vetmate_authorize_ssr", { p_user: identity.user.id, p_session: identity.sessionId }).maybeSingle<Viewer>();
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
  const profile = await db.from("vetmate_profiles").upsert({ user_id: userId, full_name: name.slice(0,120) }, { onConflict: "user_id", ignoreDuplicates: true });
  if (profile.error) throw new Error("Profile unavailable.");
  const { data, error } = await db.rpc("vetmate_register_ssr", { p_user: userId, p_session: providerSessionId });
  if (error || data !== true) throw new Error("Session unavailable.");
  (await cookies()).delete("vetmate-session");
}
export async function endSession(global = false) {
  const identity = await verifiedIdentity();
  const client = identity?.client ?? await providerClient();
  if (identity) {
    const { error } = await sessionDatabase().rpc("vetmate_revoke_ssr", { p_user: identity.user.id, p_session: identity.sessionId, p_global: global });
    if (error) throw new Error("Could not sign out. Please retry.");
  }
  // Call the provider endpoint directly: SDK local signOut clears credentials
  // before its network call, making a retry impossible after a transient error.
  const { data: stored } = await client.auth.getSession();
  const token = stored.session?.access_token;
  if (token && !identity) return "verification-pending" as const;
  if (token) {
    const { error } = await client.auth.admin.signOut(token, global ? "global" : "local");
    if (error && error.code !== "session_not_found" && error.code !== "user_not_found") return "provider-pending" as const;
  }

  const jar = await cookies();
  for (const item of jar.getAll()) if (item.name.startsWith("vetmate-auth") || item.name === "vetmate-session") jar.set(item.name, "", { ...cookieOptions(), maxAge: 0 });
  return "complete" as const;
}
