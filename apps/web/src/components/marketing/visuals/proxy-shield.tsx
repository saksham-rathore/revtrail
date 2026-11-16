"use client";

import { motion } from "motion/react";
import { type ReactNode, useRef } from "react";
import { BrowserGlyph, useVisualMotion, type VisualProps, VisualRoot } from "./shared";

export function ProxyShieldVisual({ className }: VisualProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { active } = useVisualMotion(ref);

  return (
    <VisualRoot
      ref={ref}
      className={`flex items-center justify-center px-4 py-5 sm:px-8 ${className ?? ""}`}
      label="Ad blockers bounce third-party analytics requests while first-party requests to /_rt/collect pass through to Revtrail"
    >
      <div className="w-full max-w-[560px] space-y-3">
        <div className="grid grid-cols-2 gap-2.5">
          <BlockedSource label="third-party pixel" />
          <BlockedSource label="analytics domain" />
        </div>

        <div className="flex justify-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-white px-3 py-1.5 text-[12px] font-medium text-emerald-800 shadow-[0_4px_12px_-10px_rgba(15,23,42,.4)]">
            <i className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <code className="font-mono">/_rt/collect · POST</code>
          </span>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_22px_76px_22px_minmax(0,1fr)] items-center gap-1">
          <ProxyNode label="myapp.com" icon={<BrowserGlyph size={21} />} />
          <RouteBeam active={active} delay={0} />
          <div className="flex flex-col items-center">
            <div className="flex h-[76px] w-[76px] items-center justify-center rounded-[20px] border border-blue-200 bg-blue-50/80 shadow-[0_8px_20px_-16px_rgba(15,23,42,.5)]">
              <ShieldGlyph />
            </div>
            <span className="mt-1.5 whitespace-nowrap text-[12px] font-semibold text-neutral-700">
              First-party route
            </span>
          </div>
          <RouteBeam active={active} delay={0.5} />
          <ProxyNode label="Revtrail edge" icon={<EdgeGlyph />} accent />
        </div>
      </div>
    </VisualRoot>
  );
}

function BlockedSource({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center gap-1.5 rounded-full border border-red-100 bg-white px-2 py-2 text-[12px] font-medium text-neutral-600 shadow-[0_4px_12px_-10px_rgba(15,23,42,.35)]">
      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-red-50 text-red-600">
        <CrossGlyph />
      </span>
      <span className="whitespace-nowrap">{label}</span>
    </div>
  );
}

function ProxyNode({
  label,
  icon,
  accent = false,
}: {
  label: string;
  icon: ReactNode;
  accent?: boolean;
}) {
  return (
    <div
      className={`flex h-[76px] min-w-0 flex-col items-center justify-center gap-2 rounded-[16px] border bg-white px-1 shadow-[0_6px_18px_-15px_rgba(15,23,42,.45)] ${
        accent ? "border-blue-100" : "border-neutral-200"
      }`}
    >
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-full ${
          accent ? "bg-blue-50 text-blue-600" : "bg-neutral-50 text-neutral-600"
        }`}
      >
        {icon}
      </span>
      <span className="whitespace-nowrap text-[12px] font-semibold leading-none text-neutral-700">
        {label}
      </span>
    </div>
  );
}

function RouteBeam({ active, delay }: { active: boolean; delay: number }) {
  return (
    <span className="relative h-px w-full border-t border-dashed border-emerald-300">
      <motion.i
        className="absolute -top-[3px] left-1/2 h-1.5 w-1.5 rounded-full bg-emerald-500"
        initial={false}
        animate={active ? { x: [-7, 7], opacity: [0, 1, 0] } : { x: 0, opacity: 0.28 }}
        transition={{ duration: 2, delay, repeat: active ? Infinity : 0, ease: "linear" }}
      />
    </span>
  );
}

function CrossGlyph() {
  return (
    <svg viewBox="0 0 12 12" width="10" height="10" fill="none" aria-hidden="true">
      <path d="m3 3 6 6M9 3 3 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function ShieldGlyph() {
  return (
    <svg viewBox="0 0 52 60" width="44" height="52" fill="none" aria-hidden="true">
      <path
        d="M26 3 47 11v18c0 16.3-12.7 24.6-21 28C17.7 53.6 5 45.3 5 29V11l21-8Z"
        fill="white"
        stroke="var(--bar-pages)"
        strokeWidth="1.5"
      />
      <path
        d="m16 29 7 7 14-16"
        stroke="var(--accent)"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function EdgeGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true">
      <path
        d="M4 12h15m-5-5 5 5-5 5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
