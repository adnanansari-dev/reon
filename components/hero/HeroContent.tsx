"use client";

import Link from "next/link";
import FloatingBadge from "./FloatingBadge";
import FloatingBadges from "./FloatingBadges";

export default function HeroContent() {
  return (
    <section className="relative z-10 w-full pt-24 sm:pt-32 lg:pt-36 pb-10 lg:pb-12 px-6 flex flex-col items-center text-center">
      <div className="w-full max-w-5xl mx-auto flex flex-col items-center">
        
        {/* Top Badge */}
        <FloatingBadge text="AI-Powered Veterinary Intelligence" />

        {/* Main Title */}
        <h1

          className="hero-enter w-full text-[clamp(2rem,8.6vw,3.25rem)] sm:text-5xl lg:text-[64px] font-extrabold tracking-tight text-[#0A1828] leading-[1.12] transform-gpu"
        >
          Smarter Livestock Care. <br className="hidden sm:block" />
          Powered by <span className="text-[#2563EB]">AI.</span>
        </h1>

        {/* Paragraph */}
        <p

          style={{ animationDelay: "100ms" }}
          className="hero-enter mt-6 text-base sm:text-lg text-slate-600 max-w-xl mx-auto leading-relaxed font-normal transform-gpu"
        >
          Ask farm-care questions with VetMate’s text assistant. Explore our plans for livestock records, health observations and veterinary collaboration.
        </p>

        {/* Action Buttons */}
        <div

          style={{ animationDelay: "200ms" }}
          className="hero-enter mt-8 flex items-center justify-center gap-4"
        >
          <Link href="/auth">
            <div

              className="group relative overflow-hidden rounded-full bg-[#0F3D5E] px-4 sm:px-8 py-3.5 text-sm font-semibold text-white shadow-md cursor-pointer transform-gpu transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[.97] hover:-translate-y-0.5 hover:bg-[#134A72] hover:shadow-lg hover:shadow-blue-900/20"
            >
              <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-1000 ease-in-out group-hover:translate-x-full" />
              <span className="relative z-10">Get Started</span>
            </div>
          </Link>

          <a href="#features"

            className="rounded-full border border-slate-300 bg-white/80 px-4 sm:px-8 py-3.5 text-sm font-medium text-slate-800 shadow-xs backdrop-blur-xs cursor-pointer transform-gpu transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-slate-400 hover:bg-white hover:shadow-md"
          >
            Learn More
          </a>
        </div>

        {/* Badges placed right below the buttons! */}
        <div className="mt-12 w-full flex justify-center">
          <FloatingBadges />
        </div>

      </div>
    </section>
  );
}
