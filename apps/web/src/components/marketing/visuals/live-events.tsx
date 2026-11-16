"use client";

import { motion } from "motion/react";
import { useRef } from "react";
import {
  formatSampleCurrency,
  formatSampleNumber,
  marketingSampleData,
} from "@/components/marketing/sample-data";
import { useVisualMotion, type VisualProps, VisualRoot } from "./shared";

const events = [
  { kind: "pageview", detail: "/pricing", time: "now", color: "var(--accent)", icon: "page" },
  {
    kind: "signup",
    detail: "/signup",
    time: "4s",
    color: "var(--muted-foreground)",
    icon: "person",
  },
  {
    kind: "revenue",
    detail: marketingSampleData.recentPayment.detail,
    time: marketingSampleData.recentPayment.time,
    amount: marketingSampleData.recentPayment.amount,
    source: marketingSampleData.recentPayment.source,
    color: "var(--success)",
    icon: "coin",
  },
];

export function LiveEventsVisual({ className }: VisualProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { active } = useVisualMotion(ref);

  return (
    <VisualRoot
      ref={ref}
      className={`flex items-center justify-center px-4 py-7 sm:px-8 ${className ?? ""}`}
      label={`Live event stream: a pageview of /pricing now, a signup 4 seconds ago, and a ${formatSampleNumber(marketingSampleData.recentPayment.amount)} dollar revenue event from ${marketingSampleData.recentPayment.source} ${marketingSampleData.recentPayment.time} ago`}
    >
      <div className="relative w-full max-w-[560px] rounded-[18px] border border-neutral-200 bg-white/90 px-3 py-2 shadow-[0_12px_28px_-25px_rgba(15,23,42,.5)] sm:px-4">
        <div className="flex items-center justify-between border-b border-neutral-100 px-1 py-2.5">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-neutral-700 sm:text-[12px]">
            <span className="relative flex h-2 w-2">
              <motion.i
                className="absolute inset-0 rounded-full bg-blue-500"
                animate={active ? { opacity: [0.7, 0], scale: [1, 2.4] } : { opacity: 0, scale: 1 }}
                transition={{ duration: 1.8, repeat: active ? Infinity : 0, ease: "easeOut" }}
              />
              <i className="relative m-auto h-1.5 w-1.5 rounded-full bg-blue-600" />
            </span>
            Events arriving
          </div>
          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[9px] font-semibold tracking-[.08em] text-blue-700">
            LIVE
          </span>
        </div>
        <div className="relative space-y-1 py-1">
          <div className="absolute bottom-7 left-[17px] top-7 w-px bg-neutral-100" />
          {events.map((event, index) => (
            <motion.div
              key={event.kind}
              initial={false}
              animate={active ? { opacity: [0, 1], y: [10, 0] } : { opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.12 * index, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex items-center gap-3 rounded-xl px-1 py-3 sm:gap-3.5 sm:px-2"
            >
              <span
                className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-neutral-100 bg-white text-neutral-500 shadow-[0_3px_10px_-8px_rgba(0,0,0,.45)]"
                style={{ color: event.color }}
              >
                <EventGlyph kind={event.icon} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold capitalize text-neutral-800 sm:text-[12px]">
                    {event.kind}
                  </span>
                  {event.kind === "pageview" && (
                    <span className="rounded-md bg-neutral-50 px-1.5 py-0.5 text-[9px] font-medium text-neutral-500">
                      pageview
                    </span>
                  )}
                </div>
                <p className="mt-1 truncate text-[10px] text-neutral-500 sm:text-[11px]">
                  {event.detail}
                </p>
              </div>
              {event.kind === "revenue" && event.amount !== undefined && (
                <span className="mr-1 font-semibold tabular-nums text-emerald-700 sm:text-[13px]">
                  +{formatSampleCurrency(event.amount)}
                </span>
              )}
              <span className="w-7 shrink-0 text-right text-[10px] tabular-nums text-neutral-400">
                {event.time}
              </span>
            </motion.div>
          ))}
        </div>
        <div className="flex items-center justify-between border-t border-neutral-100 px-1 py-2 text-[9px] text-neutral-400 sm:px-2">
          <span>3 events · this site</span>
          <span className="font-medium text-neutral-500">Updated just now</span>
        </div>
      </div>
    </VisualRoot>
  );
}

function EventGlyph({ kind }: { kind: string }) {
  if (kind === "page")
    return (
      <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
        <rect
          x="2.5"
          y="2"
          width="11"
          height="12"
          rx="1.5"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <path
          d="M5 5h6M5 8h6M5 11h3"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    );
  if (kind === "person")
    return (
      <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
        <circle cx="8" cy="5.2" r="2.4" stroke="currentColor" strokeWidth="1.3" />
        <path
          d="M3.5 13c.4-2.1 2-3.2 4.5-3.2s4.1 1.1 4.5 3.2"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    );
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.3" />
      <path
        d="M8 4.5v7M10.1 6.2c-.5-1.1-3.8-1.1-4.2.2-.4 1.3 4.3.5 4.1 2-.1 1.4-3.5 1.8-4.3.3"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
    </svg>
  );
}
