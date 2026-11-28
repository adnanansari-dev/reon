import Link from "next/link";
import { logout, logoutEverywhere } from "../actions";
export const dynamic = "force-dynamic";
export default async function LogoutPage({ searchParams }: { searchParams: Promise<{ status?: string; scope?: string }> }) {
 const query = await searchParams;
 const pending = query.status === "provider-pending" || query.status === "verification-pending";
 return <main className="mx-auto max-w-md p-6 space-y-4"><h1 className="text-xl font-bold">Sign-out status</h1>
 {pending ? <><p role="status">{query.status === "verification-pending" ? "Identity verification is unavailable; sign-out could not be completed. Please retry." : "VetMate access has been revoked. Provider sign-out could not be confirmed. Your credentials are kept only so you can retry."}</p><form action={query.scope === "global" ? logoutEverywhere : logout}><button className="min-h-11 underline focus-visible:outline-2">Retry provider sign-out</button></form></> : <p role="status">Sign-out is complete on this browser.</p>}
 <Link className="inline-block min-h-11 underline" href="/auth">Return to sign in</Link></main>;
}
