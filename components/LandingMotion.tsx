"use client";

import { useEffect } from "react";

export default function LandingMotion() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        target.toggleAttribute("data-offscreen", !isIntersecting);
        if (target.hasAttribute("data-reveal")) {
          if (isIntersecting) {
            target.removeAttribute("data-reveal-pending");
            observer.unobserve(target);
          } else {
            target.setAttribute("data-reveal-pending", "");
          }
        }
      }
    });
    document.querySelectorAll(".vetmate-landing :is([data-reveal], [data-loop], .animate-badge-float, .animate-ping, .animate-pulse)").forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, []);
  return null;
}
