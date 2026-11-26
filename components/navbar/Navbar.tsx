"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    ["Features", "#features"],
    ["Livestock Keepers", "#livestock-keepers"], // Fixed section ID to match Farmers.tsx
    ["Veterinarians", "#vets"],
    ["AI Insights", "#insights"],
    ["How It Works", "#how-it-works"],
  ];

  return (
    <nav aria-label="Primary" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
    }} onKeyDown={(event) => {
      if (event.key === "Escape" && menuOpen) {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    }} className="fixed top-0 left-0 z-50 w-full flex justify-center px-0 pt-0 transition-all duration-500 ease-in-out pointer-events-none">
      <div
        className={`relative pointer-events-auto w-full flex items-center justify-between transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isScrolled
            ? "max-w-5xl mt-4 mx-2 sm:mx-6 rounded-2xl border border-gray-200/80 bg-white/80 px-3 py-2 lg:px-8 lg:py-3 shadow-lg backdrop-blur-md"
            : "max-w-7xl mt-0 mx-auto rounded-none border-b border-transparent bg-white/0 px-4 py-2 lg:px-8 lg:py-5 shadow-none backdrop-blur-none"
        }`}
      >
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3">
          <div className="h-5 w-5 rotate-45 rounded-sm border-2 border-[#0F3D5E]" />
          <span className="text-xl font-bold tracking-tight text-[#0F3D5E]">
            VetMate
          </span>
        </Link>

        {/* Links */}
        <ul className="hidden lg:flex items-center gap-8 lg:gap-10 text-[15px] font-medium text-gray-700">
          {navLinks.map(([title, href]) => (
            <li key={title}>
              <a
                href={href}

                className="group relative inline-block transition-colors duration-300 hover:text-[#0F3D5E]"
              >
                {title}
                <span className="absolute left-0 -bottom-2 h-0.5 w-full origin-left scale-x-0 rounded-full bg-[#2563EB] transition-transform duration-500 ease-out group-hover:scale-x-100" />
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-1.5">
          <Link href="/auth" className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full bg-[#0F3D5E] px-3 sm:px-6 font-semibold text-white transition-transform hover:scale-105">
            Get Started
          </Link>
          <button ref={menuButton} type="button" aria-expanded={menuOpen} aria-controls="landing-menu"
            onClick={() => setMenuOpen(!menuOpen)}
            className="min-h-11 rounded-xl px-2 font-semibold text-[#0F3D5E] lg:hidden">
            Menu
          </button>
        </div>
        <ul id="landing-menu" hidden={!menuOpen} className="absolute inset-x-0 top-full mt-1 max-h-[65dvh] overflow-y-auto rounded-2xl border border-gray-200 bg-white p-2 shadow-lg lg:hidden">
          {navLinks.map(([title, href]) => (
            <li key={href}>
              <a href={href} onClick={() => setMenuOpen(false)} className="flex min-h-11 items-center rounded-xl px-4 text-gray-700 hover:bg-slate-50">{title}</a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
