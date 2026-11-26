"use client";

import { useState } from "react";
import LandingDialog from "@/components/ui/LandingDialog";
import Image from "next/image";
import { featureSections, FeatureSection } from "./featureData";

export default function Features() {
  const [selectedFeature, setSelectedFeature] = useState<FeatureSection | null>(null);

  return (
    <section id="features" className="w-full py-12 sm:py-16 lg:py-24 px-4 sm:px-6 lg:px-12 max-w-7xl mx-auto space-y-8 sm:space-y-12 lg:space-y-16 relative">
      {/* Keyframes for smooth infinite badge floating */}
      <style>{`
        @keyframes badgeFloat {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-6px);
          }
        }
        .animate-badge-float {
          animation: badgeFloat 3.5s ease-in-out infinite;
        }
      `}</style>

      {/* Title & Subtitle with Scroll Animation */}
      <AnimatedHeader />

      {/* Feature Blocks with Scroll Animation */}
      <div className="w-full flex flex-col gap-12 sm:gap-20 lg:gap-28 pt-8">
        {featureSections.map((feature, index) => (
          <AnimatedFeatureRow
            key={feature.id}
            feature={feature}
            isEven={index % 2 === 0}
            onSelectFeature={(selected) => setSelectedFeature(selected)}
          />
        ))}
      </div>

      {/* POPUP MODAL */}
      {selectedFeature && (
        <LandingDialog {...selectedFeature} {...selectedFeature.popupDetails} onClose={() => setSelectedFeature(null)} />
      )}
    </section>
  );
}

{/* --- HELPER COMPONENTS FOR ANIMATIONS --- */}

function AnimatedHeader() {
  return (
    <div
      data-reveal
      style={{ transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)" }}
      className={`text-center flex flex-col items-center transition-all duration-1000 transform`}
    >
      <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-[#0F172A] tracking-tight">
        Feature<span className="text-[#2563EB]">s</span>
      </h2>
      <p className="mt-4 text-base text-slate-600 max-w-xl leading-relaxed font-normal">
        Explore the tools planned for animal records, farm monitoring and veterinary follow-up.
      </p>
    </div>
  );
}

interface AnimatedFeatureRowProps {
  feature: FeatureSection;
  isEven: boolean;
  onSelectFeature: (feature: FeatureSection) => void;
}

function AnimatedFeatureRow({ feature, isEven, onSelectFeature }: AnimatedFeatureRowProps) {
  return (
    <div
      data-reveal
      style={{ transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)" }}
      className={`flex flex-col lg:flex-row items-center gap-10 lg:gap-16 transition-all duration-1000 transform ${
        isEven ? "" : "lg:flex-row-reverse"
      }`}
    >
      {/* Text Side */}
      <div className="flex-1 text-left space-y-5">
        {/* Floating Badge */}
        <span className={`inline-block text-xs font-bold px-3 py-1 rounded-full border animate-badge-float ${feature.tagColor}`}>
          {feature.tag}
        </span>

        <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          {feature.title}
        </h3>

        <p className="text-slate-600 text-base leading-relaxed">
          {feature.description}
        </p>

        {/* Styled Interactive Action Button (#0F172A) */}
        <div>
          <button
            onClick={() => onSelectFeature(feature)}
            className="inline-flex items-center gap-2.5 px-5 py-2.5 bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-semibold rounded-xl shadow-md hover:shadow-slate-900/20 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 group"
          >
            <span>Learn more</span>
            <svg
              className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </button>
        </div>
      </div>

      {/* Clickable Image Frame with Next.js Image */}
      <button type="button" aria-label={`Preview ${feature.title}`}
        onClick={() => onSelectFeature(feature)}
        className="w-full h-64 sm:h-80 lg:flex-1 bg-slate-100/90 border border-slate-200 rounded-3xl flex flex-col items-center justify-center text-slate-400 font-medium shadow-sm hover:border-blue-300 hover:shadow-md transition-all cursor-pointer group relative overflow-hidden"
      >
        {/* Mock Window Top Bar */}
        <div className="absolute top-0 inset-x-0 h-9 px-4 bg-slate-200/50 border-b border-slate-200/80 flex items-center gap-2 z-20">
          <div className="w-2.5 h-2.5 rounded-full bg-slate-300" />
          <div className="w-2.5 h-2.5 rounded-full bg-slate-300" />
          <div className="w-2.5 h-2.5 rounded-full bg-slate-300" />
        </div>

        {/* Feature Image */}
        {feature.image && (
          <div className="absolute inset-0 pt-9 w-full h-full">
            <Image
              src={feature.image}
              alt={feature.title}
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
            />
          </div>
        )}
      </button>
    </div>
  );
}
