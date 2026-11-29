import type { Metadata } from "next";
import { currentUser, destination } from "@/lib/auth/session";
import { authenticationOrigin } from "@/lib/auth/deployment";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import localFont from "next/font/local";
import LandingMotion from "@/components/LandingMotion";
import "./landing.css";
import Navbar from "@/components/navbar/Navbar";
import Hero from "@/components/hero/Hero";
import FeatureMarquee from "@/components/features/FeatureMarquee";
import Features from "@/components/features/Features";
import Comparison from "@/components/comparison/Comparison";
import AiInsights from "@/components/insights/AiInsights";
import Farmers from "@/components/farmers/Farmer";
import Vets from "@/components/vets/Vets";
import HowItWorks from "@/components/how it works/HowItWorks";
import Security from "@/components/security/Security";
import Faq from "@/components/faq/Faq";
import Cta from "@/components/cta/Cta";
import Footer from "@/components/footer/Footer";

const jakarta = localFont({ src: "./plus-jakarta-sans-latin.woff2", weight: "200 800", display: "swap" });

const title = "VetMate | Livestock care for keepers and veterinarians";
const description = "Explore VetMate’s farm-care text assistant and planned tools for animal records, health observations and veterinary collaboration.";

export const metadata: Metadata = {
  title,
  description,
  icons: { icon: "/favicon.ico", apple: "/favicon.ico" },
  openGraph: { type: "website", title, description },
  twitter: { card: "summary", title, description },
};

export default async function Home() {
  // Keep this request-dependent even when disabled auth skips cookies().
  await connection();
  if (authenticationOrigin() !== null) {
    const user = await currentUser();
    if (user) redirect(destination(user));
  }
  return (
    <main className={`${jakarta.className} vetmate-landing min-h-[200vh] bg-slate-50 relative selection:bg-blue-500 selection:text-white overflow-x-clip`}>
      <LandingMotion />
      <a className="landing-skip" href="#features">Skip to features</a>
      <Navbar />

      <section className="relative w-full">
        <Hero />
      </section>

      <FeatureMarquee />
      <Features />
      <Comparison />
      <AiInsights />
      <Farmers />
      <Vets />
      <HowItWorks />
      <Security />
      <Faq />
      <Cta />
      <Footer />
    </main>
  );
}
