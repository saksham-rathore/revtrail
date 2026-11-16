"use client";

import { motion } from "motion/react";
import { useRef } from "react";
import {
  formatSampleCurrency,
  formatSampleNumber,
  marketingSampleData,
  marketingSampleTotals,
} from "@/components/marketing/sample-data";
import { useVisualMotion, type VisualProps, VisualRoot } from "./shared";

const sources = marketingSampleData.revenueBySource;
const maximum = Math.max(...sources.map((source) => source.sevenDayRevenue));
const revenueBreakdownLabel = sources
  .map(
    (source) =>
      `${source.name} ${formatSampleNumber(source.sevenDayRevenue)} dollars and ${source.sevenDayCustomers} customers`,
  )
  .join("; ");

export function RevenueBarsVisual({ className }: VisualProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { active } = useVisualMotion(ref);

  return (
    <VisualRoot
      ref={ref}
      className={`flex items-center justify-center px-4 py-4 sm:px-7 ${className ?? ""}`}
      label={`Revenue by source, ${marketingSampleData.periods.revenue.toLowerCase()}: ${revenueBreakdownLabel}. Total ${formatSampleNumber(marketingSampleTotals.sevenDayRevenue)} dollars and ${formatSampleNumber(marketingSampleTotals.sevenDayCustomers)} paying customers.`}
    >
      <div className="w-full max-w-[560px] text-neutral-700">
        <header className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[13px] font-semibold text-neutral-700">
              Revenue · {marketingSampleData.periods.revenue.toLowerCase()}
            </p>
            <p className="mt-1 text-[11px] text-neutral-500">Sample account</p>
          </div>
          <div className="shrink-0 text-right tabular-nums">
            <p className="text-[24px] font-semibold leading-none tracking-[-.035em] text-neutral-900">
              {formatSampleCurrency(marketingSampleTotals.sevenDayRevenue)}
            </p>
            <p className="mt-1.5 text-[12px] text-neutral-500">
              {formatSampleNumber(marketingSampleTotals.sevenDayCustomers)} paying customers
            </p>
          </div>
        </header>

        <div className="mt-3 flex items-center gap-2 rounded-xl border border-blue-100 bg-white px-3 py-2 shadow-[0_5px_15px_-13px_rgba(15,23,42,.35)]">
          <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" />
          <span className="text-[12px] font-semibold text-neutral-800">Google</span>
          <span className="ml-auto whitespace-nowrap text-[12px] font-medium tabular-nums text-neutral-700">
            {formatSampleCurrency(sources[0].sevenDayRevenue)}{" "}
            <span className="text-neutral-400">·</span> {sources[0].sevenDayCustomers} customers
          </span>
        </div>

        <div className="relative mt-2 h-6" aria-hidden="true">
          <motion.div
            className="absolute left-[23%] top-0 flex items-center gap-1 text-blue-700"
            initial={false}
            animate={active ? { x: [-5, 8, -5], y: [0, 2, 0] } : { x: 0, y: 0 }}
            transition={{ duration: 5.2, repeat: active ? Infinity : 0, ease: "easeInOut" }}
          >
            <CursorGlyph />
            <span className="rounded-full border border-blue-100 bg-white px-2 py-0.5 text-[10px] font-semibold leading-none shadow-[0_3px_10px_-8px_rgba(15,23,42,.45)]">
              You
            </span>
          </motion.div>
          <motion.div
            className="absolute left-[67%] top-0 flex items-center gap-1 text-neutral-600"
            initial={false}
            animate={active ? { x: [6, -8, 6], y: [1, -1, 1] } : { x: 0, y: 0 }}
            transition={{ duration: 6, repeat: active ? Infinity : 0, ease: "easeInOut" }}
          >
            <CursorGlyph />
            <span className="rounded-full border border-neutral-200 bg-white px-2 py-0.5 text-[10px] font-semibold leading-none shadow-[0_3px_10px_-8px_rgba(15,23,42,.45)]">
              Claude
            </span>
          </motion.div>
        </div>

        <div className="relative mt-1">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[126px]"
            aria-hidden="true"
          >
            {[28, 56, 84, 112].map((top) => (
              <span
                key={top}
                className="absolute inset-x-0 border-t border-dashed border-neutral-200/80"
                style={{ top }}
              />
            ))}
          </div>
          <div className="grid grid-cols-5 gap-1">
            {sources.map((source, index) => {
              const percent = source.sevenDayRevenue / maximum;
              const barHeight = percent * 82;
              return (
                <div key={source.name} className="relative min-w-0">
                  <div className="relative h-[126px]">
                    <div
                      className="absolute left-1/2 z-10 flex -translate-x-1/2 flex-col items-center whitespace-nowrap text-center tabular-nums"
                      style={{ bottom: `${barHeight + 5}px` }}
                    >
                      <span className="text-[10px] font-semibold leading-[13px] text-neutral-800">
                        {formatSampleCurrency(source.sevenDayRevenue)}
                      </span>
                      <span className="text-[9px] leading-[12px] text-neutral-500">
                        {source.sevenDayCustomers} customers
                      </span>
                    </div>
                    <div className="absolute inset-x-0 bottom-0 flex h-[82px] items-end justify-center">
                      <motion.div
                        className={`w-[22px] rounded-t-[7px] shadow-[0_4px_11px_-9px_rgba(37,99,235,.7)] sm:w-[32px] ${
                          index === 0
                            ? "bg-gradient-to-t from-blue-400 to-blue-600"
                            : index === 1
                              ? "bg-blue-400"
                              : index === 2
                                ? "bg-blue-300"
                                : "bg-blue-200"
                        }`}
                        style={{ height: `${barHeight}px`, transformOrigin: "bottom" }}
                        initial={false}
                        animate={active ? { scaleY: [0, 1] } : { scaleY: 1 }}
                        transition={{
                          duration: 0.8,
                          delay: index * 0.12,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      />
                    </div>
                  </div>
                  <p className="mt-2 min-h-[30px] text-center text-[12px] font-medium leading-[14px] text-neutral-600">
                    {source.name}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </VisualRoot>
  );
}

function CursorGlyph() {
  return (
    <svg viewBox="0 0 16 18" width="11" height="13" fill="none" aria-hidden="true">
      <path
        d="M2 1.4v13.2l3.7-3.6 2.2 5.1 2.1-.9-2.2-5.1 5.1-.2L2 1.4Z"
        fill="white"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
    </svg>
  );
}
