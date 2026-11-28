import { requirePage } from "@/lib/auth/session";
import { logout, logoutEverywhere } from "@/app/auth/actions";
import DashboardShell from "@/livestock/DashboardShell";
import AiChatHub from "@/livestock/AI/AiChatHub";

export default async function LivestockDashboard() {
  const user = await requirePage("/livestock-dashboard");

  return (
    <DashboardShell user={{ name: user.full_name, email: user.email }}>
      <form action={logout} className="text-right"><button className="min-h-11 px-3 underline">Sign out</button></form><form action={logoutEverywhere}><button className="min-h-11 underline">Sign out everywhere</button></form>
      <AiChatHub />
    </DashboardShell>
  );
}
