import { logout, logoutEverywhere } from "@/app/auth/actions";
import { requirePage } from "@/lib/auth/session";

export default async function VetDashboard() {
  await requirePage("/vet-dashboard");
  return (
    <main className="mx-auto max-w-lg p-6">
      <h1 className="text-2xl font-semibold">Veterinarian profile saved</h1>
      <p className="my-4">Your clinical workspace and credential verification are planned. No patient records are available here.</p>
      <form action={logout}><button className="min-h-11 underline">Sign out</button></form><form action={logoutEverywhere}><button className="min-h-11 underline">Sign out everywhere</button></form>
    </main>
  );
}
