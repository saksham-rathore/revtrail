"use client";

import Lenis from "lenis";
import { type ReactNode, useEffect } from "react";

export function MarketingProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lenis: Lenis | null = null;
    let frame = 0;

    const configure = () => {
      if (lenis) {
        lenis.destroy();
        cancelAnimationFrame(frame);
        lenis = null;
      }
      if (motionPreference.matches) return;

      lenis = new Lenis({ smoothWheel: true, syncTouch: false });
      const raf = (time: number) => {
        lenis?.raf(time);
        frame = requestAnimationFrame(raf);
      };
      frame = requestAnimationFrame(raf);
    };

    configure();
    motionPreference.addEventListener("change", configure);
    return () => {
      motionPreference.removeEventListener("change", configure);
      if (lenis) lenis.destroy();
      cancelAnimationFrame(frame);
    };
  }, []);

  return <>{children}</>;
}
