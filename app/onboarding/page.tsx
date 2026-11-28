import { requirePage } from "@/lib/auth/session";
import { logout, logoutEverywhere } from "@/app/auth/actions";
import OnboardingForm from "@/components/auth/OnboardingForm";

export default async function OnboardingPage() {
  const user = await requirePage("/onboarding");
  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <section className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h1 className="text-center text-2xl font-bold text-slate-900">Set up your VetMate profile</h1>
        <OnboardingForm name={user.full_name} email={user.email} phone={user.contact_phone ?? ""} saved={user.personal_info_saved} />
        <form action={logout}><button className="mt-4 min-h-11 text-sm underline">Sign out</button></form><form action={logoutEverywhere}><button className="min-h-11 underline">Sign out everywhere</button></form>
      </section>
    </main>
  );
}
