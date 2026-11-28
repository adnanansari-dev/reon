"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";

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

      <p className="text-center text-sm text-slate-500">Email and password sign-in is coming in the next step.</p>
    </motion.div>
  );
}
