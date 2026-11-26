"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requirePage } from "@/lib/auth/session";
import { sessionDatabase } from "@/lib/auth/supabase";

export async function saveOnboarding(_previous: { error: string; saved: boolean }, form: FormData) {
  const user = await requirePage("/onboarding");
  const db = sessionDatabase();
  if (form.get("step") === "details") {
    const name = String(form.get("name") ?? "").trim();
    const phone = String(form.get("phone") ?? "").trim();
    if (!name || name.length > 120 || (phone && !/^[+0-9 ()-]{5,30}$/.test(phone))) {
      return { saved: false, error: "Enter your name and check the optional phone number." };
    }
    const { error } = await db.from("vetmate_profiles").update({
      full_name: name, contact_phone: phone || null, personal_info_saved: true,
    }).eq("user_id", user.user_id).is("completed_at", null).select("user_id").single();
    if (error) return { saved: false, error: "Could not save your details. Please try again." };
    revalidatePath("/onboarding");
    return { saved: true, error: "" };
  }
  const role = form.get("role");
  if (!user.personal_info_saved || form.get("step") !== "role" || (role !== "livestock_keeper" && role !== "vet")) {
    return { saved: user.personal_info_saved, error: "Complete your details and choose a role." };
  }
  const { error } = await db.from("vetmate_profiles").update({
    requested_role: role, completed_at: new Date().toISOString(),
  }).eq("user_id", user.user_id).eq("personal_info_saved", true).is("completed_at", null).select("user_id").single();
  if (error) return { saved: true, error: "Could not finish setup. Refresh and try again." };
  redirect(role === "vet" ? "/vet-dashboard" : "/livestock-dashboard");
}
