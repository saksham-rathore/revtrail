"use client";

import { motion } from "motion/react";
import { type ReactNode, useRef } from "react";
import { BrowserGlyph, TrailMark, useVisualMotion, type VisualProps, VisualRoot } from "./shared";

export function TrackingBeamVisual({ className }: VisualProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { active } = useVisualMotion(ref);

  return (
    <VisualRoot
      ref={ref}
      className={`flex items-center justify-center px-4 py-5 sm:px-8 ${className ?? ""}`}
      label="Tracking flow from your website through the Revtrail script to the edge collector, dashboard, and Claude; the script is 2 kilobytes gzipped and sends no cookies"
    >
      <div className="w-full max-w-[560px]">
        <div className="grid grid-cols-[minmax(0,1fr)_20px_minmax(0,1fr)_20px_minmax(0,1fr)] items-center gap-1">
          <FlowNode icon={<BrowserGlyph size={21} />} label="Your site" />
          <Beam active={active} delay={0} />
          <FlowNode
            icon={<span className="text-[17px] font-bold tracking-[-.06em] text-blue-600">JS</span>}
            label="trail.js"
            accent
          />
          <Beam active={active} delay={0.35} />
          <FlowNode icon={<TrailMark size={21} />} label="Revtrail" accent />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[12px]">
          <code className="rounded-full border border-blue-100 bg-white px-2.5 py-1 font-mono text-[11px] text-blue-700">
            /_rt/collect
          </code>
          <span className="rounded-full border border-neutral-200 bg-white px-2.5 py-1 font-medium text-neutral-600">
            2 KB gzipped · no cookies
          </span>
        </div>

        <div className="mx-auto mt-4 grid max-w-[310px] grid-cols-2 gap-3">
          <OutputNode label="Dashboard" icon={<DashboardGlyph />} />
          <OutputNode label="Claude · MCP" icon={<ClaudeGlyph />} />
        </div>
      </div>
    </VisualRoot>
  );
}

function FlowNode({
  icon,
  label,
  accent = false,
}: {
  icon: ReactNode;
  label: string;
  accent?: boolean;
}) {
  return (
    <div
      className={`flex h-[78px] min-w-0 flex-col items-center justify-center gap-2 rounded-[16px] border bg-white shadow-[0_6px_18px_-15px_rgba(15,23,42,.48)] ${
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

function Beam({ active, delay }: { active: boolean; delay: number }) {
  return (
    <span className="relative h-px w-full border-t border-dashed border-blue-200">
      <motion.i
        className="absolute -top-[3px] left-1/2 h-1.5 w-1.5 rounded-full bg-blue-500"
        initial={false}
        animate={active ? { x: [-7, 7], opacity: [0, 1, 0] } : { x: 0, opacity: 0.28 }}
        transition={{ duration: 1.8, delay, repeat: active ? Infinity : 0, ease: "linear" }}
      />
    </span>
  );
}

function OutputNode({ label, icon }: { label: string; icon: ReactNode }) {
  return (
    <div className="flex h-[58px] items-center justify-center gap-2 rounded-[14px] border border-neutral-200 bg-white px-3 shadow-[0_5px_15px_-13px_rgba(15,23,42,.42)]">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutral-50 text-neutral-600">
        {icon}
      </span>
      <span className="whitespace-nowrap text-[12px] font-medium text-neutral-700">{label}</span>
    </div>
  );
}

function DashboardGlyph() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true">
      <path
        d="M4 3.5h12v13H4zM7 13v-3m3 3V7m3 6V9"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ClaudeGlyph() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true">
      <path
        d="M10 2.8 11.8 8 17 10l-5.2 1.8L10 17l-1.8-5.2L3 10l5.2-2L10 2.8Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path d="m14.7 13.1.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Z" fill="currentColor" />
    </svg>
  );
}
