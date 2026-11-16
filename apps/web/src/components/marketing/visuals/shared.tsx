"use client";

import { useInView, useReducedMotion } from "motion/react";
import type { ReactNode, RefObject } from "react";

export type VisualProps = { className?: string };

export function useVisualMotion(ref: RefObject<Element | null>) {
  const inView = useInView(ref, { once: true, amount: 0.18 });
  const reducedMotion = useReducedMotion();

  return { active: inView && reducedMotion !== true, reducedMotion: reducedMotion === true };
}

export function VisualRoot({
  ref,
  label,
  className,
  children,
}: {
  ref: RefObject<HTMLDivElement | null>;
  label: string;
  className?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div
      ref={ref}
      role="img"
      aria-label={label}
      className={`relative h-full min-h-[220px] w-full overflow-hidden ${className ?? ""}`}
      style={{
        minHeight: "clamp(240px, 50vw, 360px)",
        maskImage:
          "linear-gradient(to bottom, transparent 0%, black 4%, black 96%, transparent 100%), linear-gradient(to right, transparent 0%, black 2.5%, black 97.5%, transparent 100%)",
        maskComposite: "intersect",
        WebkitMaskImage:
          "linear-gradient(to bottom, transparent 0%, black 4%, black 96%, transparent 100%), linear-gradient(to right, transparent 0%, black 2.5%, black 97.5%, transparent 100%)",
        WebkitMaskComposite: "source-in",
      }}
    >
      {children}
    </div>
  );
}

export function TrailMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 17.5c3 0 3-11 7-11s3 10 6 10c1.5 0 2.4-1.5 3.5-4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeDasharray="1 3"
      />
      <circle cx="20" cy="12.5" r="2" fill="currentColor" />
    </svg>
  );
}

export function BrowserGlyph({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect
        x="3.25"
        y="4.25"
        width="17.5"
        height="15.5"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path d="M3.75 8.5h16.5" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="6.6" cy="6.35" r=".7" fill="currentColor" />
      <circle cx="9.1" cy="6.35" r=".7" fill="currentColor" />
    </svg>
  );
}
