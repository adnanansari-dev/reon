"use client";

import { useLayoutEffect, useId, useRef } from "react";

interface LandingDialogProps {
  title: string;
  tag: string;
  tagColor: string;
  statLabel: string;
  statValue: string;
  popupDetails: { overview: string; highlights: string[] };
  onClose: () => void;
}

export default function LandingDialog({ title, tag, tagColor, statLabel, statValue, popupDetails, onClose }: LandingDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current!;
    const previousOverflow = document.body.style.overflow;
    const trigger = document.activeElement;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <dialog ref={ref} aria-labelledby={titleId} onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => {
        if (event.target === ref.current) {
          const box = ref.current.getBoundingClientRect();
          if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) onClose();
        }
      }}
      className="fixed inset-0 m-auto w-[calc(100%_-_2rem)] max-w-2xl max-h-[calc(100dvh_-_2rem)] overflow-y-auto overscroll-contain rounded-3xl border border-slate-100 bg-white p-6 sm:p-8 shadow-2xl space-y-6 backdrop:bg-slate-900/60 backdrop:backdrop-blur-sm">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <span className={`inline-block text-xs font-bold px-3 py-1 rounded-full border animate-badge-float ${tagColor}`}>
              {tag}
            </span>
            <h3 id={titleId} className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {title}
            </h3>
          </div>

          <button
            onClick={onClose}
            className="min-w-11 min-h-11 shrink-0 grid place-items-center p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Close modal"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-4 text-slate-600 text-sm sm:text-base leading-relaxed">
          <p>{popupDetails.overview}</p>

          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Planned capabilities
            </h4>
            <ul className="space-y-2">
              {popupDetails.highlights.map((item, idx) => (
                <li key={idx} className="flex items-center gap-3 text-slate-700 text-sm">
                  <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold shrink-0">
                    ✓
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center justify-between p-4 bg-blue-50/60 border border-blue-100 rounded-2xl">
            <span className="text-sm font-medium text-slate-700">
              {statLabel}
            </span>
            <span className="text-2xl font-black text-blue-600">
              {statValue}
            </span>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white font-semibold text-sm transition-colors shadow-sm"
          >
            Close Details
          </button>
        </div>
    </dialog>
  );
}
