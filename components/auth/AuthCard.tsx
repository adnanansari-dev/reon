"use client";

import { useFormStatus } from "react-dom";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { continueWithGoogle } from "@/app/auth/actions";
import GoogleIdentityButton from "./GoogleIdentityButton";

export default function AuthCard({ failed }: { failed: boolean }) {
  const reducedMotion = useReducedMotion();
  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-100 p-8 sm:p-10 relative z-10 space-y-8 transform-gpu"
    >
      {/* Back Button */}
      <Link
        href="/"
        className="absolute top-6 left-6 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
        aria-label="Go back to homepage"
      >
        <svg
          className="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
          />
        </svg>
      </Link>

      {/* Brand Header */}
      <div className="text-center space-y-2 pt-2">
        <Link href="/" className="inline-flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-xl bg-blue-600/10 border border-blue-400/20 flex items-center justify-center text-[#2563EB] group-hover:scale-105 transition-transform">
            <svg className="w-5 h-5 rotate-45 stroke-blue-600" viewBox="0 0 24 24" fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="5" y="5" width="14" height="14" rx="3" />
            </svg>
          </div>
          <span className="text-2xl font-extrabold text-[#0F172A] tracking-tight">VetMate</span>
        </Link>
        <h1 className="text-xl font-bold text-slate-900 pt-2">Welcome back</h1>
        <p className="text-sm text-slate-500">Sign in to your VetMate account.</p>
      </div>

      {failed && <p role="alert" className="text-sm text-red-700">Google sign-in could not finish. Please try again once setup is complete.</p>}
      <GoogleIdentityButton />
      <form action={continueWithGoogle}><GoogleButton /></form>
      <p className="text-center text-sm text-slate-500">Email and password sign-in is coming in the next step.</p>
    </motion.div>
  );
}

function GoogleButton() {
  const { pending } = useFormStatus();
  return (
      <button
        type="submit" disabled={pending} aria-busy={pending}
        className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-all shadow-sm hover:shadow cursor-pointer"
      >
        <svg className="w-5 h-5" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.95H1.2v3.15C3.21 21.35 7.3 24 12 24z"/>
          <path fill="#FBBC05" d="M5.28 14.25c-.25-.72-.38-1.49-.38-2.25s.13-1.53.38-2.25V6.6H1.2C.43 8.15 0 9.89 0 12s.43 3.85 1.2 5.4l4.08-3.15z"/>
          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.3 0 3.21 2.65 1.2 6.6l4.08 3.15c.95-2.84 3.6-4.95 6.72-4.95z"/>
        </svg>
        <span>{pending ? "Connecting…" : "Use Google redirect instead"}</span>
      </button>
  );
}
