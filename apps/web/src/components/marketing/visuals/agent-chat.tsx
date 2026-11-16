"use client";

import { motion } from "motion/react";
import { useRef } from "react";
import {
  formatSampleCurrency,
  formatSampleNumber,
  marketingSampleData,
  marketingSampleTotals,
} from "@/components/marketing/sample-data";
import { AnimatedList } from "@/components/ui/animated-list";
import { TrailMark, useVisualMotion, type VisualProps, VisualRoot } from "./shared";

const enter = (active: boolean, delay: number) => ({
  initial: false as const,
  animate: active ? { opacity: [0, 1], y: [10, 0] } : { opacity: 1, y: 0 },
  transition: { duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] as const },
});

const revenueColors = ["bg-blue-600", "bg-blue-400", "bg-blue-200"] as const;
const revenueRows = marketingSampleData.revenueBySource.slice(0, 3).map((source, index) => ({
  source: source.name,
  amount: formatSampleCurrency(source.sevenDayRevenue),
  customers: formatSampleNumber(source.sevenDayCustomers),
  color: revenueColors[index] ?? "bg-blue-200",
}));
const revenueBreakdownLabel = marketingSampleData.revenueBySource
  .map(
    (source) =>
      `${source.name} at ${formatSampleNumber(source.sevenDayRevenue)} dollars and ${source.sevenDayCustomers} customers`,
  )
  .join(", ");

export function AgentChatVisual({ className }: VisualProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { active } = useVisualMotion(ref);

  return (
    <VisualRoot
      ref={ref}
      className={`flex items-center justify-center px-3 py-2.5 sm:px-6 sm:py-3 ${className ?? ""}`}
      label={`Sample agent conversation: get_revenue returns ${revenueBreakdownLabel}; ${formatSampleNumber(marketingSampleTotals.sevenDayRevenue)} dollars total across ${formatSampleNumber(marketingSampleTotals.sevenDayCustomers)} paying customers. Google led the week.`}
    >
      <div className="w-full max-w-[560px] space-y-2 text-[12px] leading-tight text-neutral-700">
        <motion.div
          {...enter(active, 0)}
          className="ml-auto max-w-[88%] rounded-[14px] rounded-br-[4px] border border-neutral-200 bg-white px-3.5 py-2 shadow-[0_5px_18px_-14px_rgba(15,23,42,.3)] sm:px-4"
        >
          <p className="text-[12px] text-neutral-800 sm:text-[13px]">
            Which source brought paying customers last week?
          </p>
        </motion.div>

        <motion.div
          {...enter(active, 0.16)}
          className="flex items-center gap-2 rounded-xl border border-neutral-200/90 bg-white/85 px-3 py-1.5 sm:px-3.5"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-blue-50 text-blue-600">
            <ToolGlyph />
          </span>
          <code className="font-mono text-[10px] text-neutral-600 sm:text-[11px]">
            get_revenue <span className="text-neutral-400">·</span>{" "}
            {marketingSampleData.periods.revenueShort}
          </code>
          <span className="ml-auto flex items-center gap-1 text-[10px] font-medium text-blue-700">
            <CheckGlyph /> complete
          </span>
        </motion.div>

        <motion.div
          {...enter(active, 0.3)}
          className="rounded-[15px] border border-neutral-200 bg-white px-3 py-2.5 shadow-[0_8px_22px_-20px_rgba(15,23,42,.4)] sm:px-4"
        >
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-semibold text-neutral-800">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                <TrailMark size={13} />
              </span>
              <span className="text-[13px]">Revenue by source</span>
            </span>
            <span className="rounded-full bg-neutral-50 px-2 py-1 text-[9px] font-semibold tracking-[.08em] text-neutral-400">
              {marketingSampleData.periods.revenue.toUpperCase()}
            </span>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-x-2 border-b border-neutral-100 pb-1 text-[9px] font-medium uppercase tracking-[.07em] text-neutral-400 sm:gap-x-5">
            <span>Source</span>
            <span>Revenue</span>
            <span>Paying</span>
          </div>
          <AnimatedList
            delay={360}
            loop
            loopPause={2800}
            paused={!active}
            className="w-full gap-1 pt-1 text-[12px] tabular-nums"
          >
            {revenueRows.map((row) => (
              <div
                key={row.source}
                className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-2 sm:gap-x-5"
              >
                <span className="flex items-center gap-2">
                  <i className={`h-1.5 w-1.5 shrink-0 rounded-full ${row.color}`} />
                  {row.source}
                </span>
                <strong className="font-semibold text-neutral-800">{row.amount}</strong>
                <span className="w-8 text-right">{row.customers}</span>
              </div>
            ))}
          </AnimatedList>
          <p className="mt-1.5 border-t border-neutral-100 pt-1.5 text-[10px] text-neutral-500">
            <strong className="font-semibold text-neutral-800">
              {formatSampleCurrency(marketingSampleTotals.sevenDayRevenue)}
            </strong>{" "}
            across {formatSampleNumber(marketingSampleTotals.sevenDayCustomers)} paying customers.
            Google led the week.
          </p>
        </motion.div>

        <motion.div
          {...enter(active, 0.46)}
          className="rounded-xl border border-neutral-200/90 bg-white/85 px-3 py-1.5 sm:px-3.5"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-600">
              <CodeGlyph />
            </span>
            <span className="min-w-0 truncate text-[11px] text-neutral-600 sm:text-[12px]">
              Add Revtrail to this repo
            </span>
          </div>
          <div className="ml-[34px] mt-1 flex items-center gap-2 text-[9px] sm:text-[10px]">
            <code className="font-mono text-neutral-500">verify_install</code>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 font-medium text-emerald-700">
              <CheckGlyph /> receiving data
            </span>
          </div>
        </motion.div>
      </div>
    </VisualRoot>
  );
}

function ToolGlyph() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true">
      <path
        d="M3 3.5h10v9H3zM5.5 6.5h5M5.5 9h3"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CheckGlyph() {
  return (
    <svg viewBox="0 0 12 12" width="11" height="11" fill="none" aria-hidden="true">
      <path
        d="m2.2 6.1 2.3 2.3 5.2-5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CodeGlyph() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true">
      <path
        d="m5.5 4-3 4 3 4m5-8 3 4-3 4M9.3 2.5 6.8 13.5"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
