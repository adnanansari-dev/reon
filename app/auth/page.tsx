import { currentUser, destination } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import localFont from "next/font/local";
import AuthCard from "@/components/auth/AuthCard";

const jakarta = localFont({ src: "../plus-jakarta-sans-latin.woff2", display: "swap" });

export default async function AuthPageRoute({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await currentUser();
  if (user) redirect(destination(user));
  const failed = (await searchParams).error === "google";
  return (
    <div className={`${jakarta.className} min-h-screen w-full bg-slate-50 flex items-center justify-center px-6 py-12 relative overflow-hidden selection:bg-blue-500 selection:text-white`}>
      {/* Background Glow Effects */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-indigo-400/10 rounded-full blur-3xl pointer-events-none" />

      <AuthCard failed={failed} />
    </div>
  );
}
