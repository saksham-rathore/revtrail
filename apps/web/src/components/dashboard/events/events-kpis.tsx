"use client";

import NumberFlow, { usePrefersReducedMotion } from "@number-flow/react";
import { motion } from "motion/react";
import { MetricInfo } from "@/components/dashboard/ui";
import { percentChange } from "@/lib/percent-change";
import styles from "./events-view.module.css";

type Kpi = {
  key: string;
  label: string;
  definition: string;
  value: React.ReactNode;
  /** Sub line: a comparison badge or a plain caption. */
  footer: React.ReactNode;
};

export function EventsKpis({
  totalEvents,
  previousTotalEvents,
  visitors,
  previousVisitors,
  topEvent,
  averageTimeOnPageMs,
}: {
  totalEvents: number;
  previousTotalEvents: number;
  visitors: number;
  previousVisitors: number;
  topEvent: { name: string; count: number } | null;
  averageTimeOnPageMs: number | null;
}) {
  const reduced = usePrefersReducedMotion();
  const kpis: Kpi[] = [
    {
      key: "total",
      label: "Total events",
      definition: "Custom events recorded in this range, across the events listed below.",
      value: <NumberFlow value={totalEvents} locales="en-US" animated={!reduced} />,
      footer: <Change current={totalEvents} previous={previousTotalEvents} />,
    },
    {
      key: "visitors",
      label: "Unique visitors",
      definition: "Distinct visitors who recorded a custom event in this range.",
      value: <NumberFlow value={visitors} locales="en-US" animated={!reduced} />,
      footer: <Change current={visitors} previous={previousVisitors} />,
    },
    {
      key: "top",
      label: "Top event",
      definition: "The custom event with the most occurrences in this range.",
      value: topEvent ? (
        <span className={styles.kpiText} title={topEvent.name}>
          {topEvent.name}
        </span>
      ) : (
        "—"
      ),
      footer: topEvent ? (
        <span className={styles.kpiQuiet}>{topEvent.count.toLocaleString("en-US")} events</span>
      ) : (
        <span className={styles.kpiQuiet}>No events yet</span>
      ),
    },
    {
      key: "time",
      label: "Avg. time on page",
      definition: "Average engaged time per page, calculated from engagement events.",
      value: <Duration ms={averageTimeOnPageMs} reduced={reduced} />,
      footer: <span className={styles.kpiQuiet}>Engagement events</span>,
    },
  ];

  return (
    <fieldset className={styles.kpiGrid}>
      <legend className={styles.visuallyHidden}>Event metrics</legend>
      {kpis.map((kpi, index) => (
        <motion.div
          key={kpi.key}
          className={styles.kpiCard}
          initial={reduced ? false : { opacity: 0.9, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: reduced ? 0 : 0.32,
            delay: reduced ? 0 : index * 0.04,
            ease: [0.16, 1, 0.3, 1],
          }}
        >
          <span className={styles.kpiTopline}>
            <span className={styles.kpiLabel}>{kpi.label}</span>
            <MetricInfo id={`event-metric-${kpi.key}`} definition={kpi.definition} />
          </span>
          <span className={styles.kpiInner}>
            <strong className={styles.kpiValue}>{kpi.value}</strong>
            {kpi.footer}
          </span>
        </motion.div>
      ))}
    </fieldset>
  );
}

function Duration({ ms, reduced }: { ms: number | null; reduced: boolean }) {
  if (ms === null) return <>—</>;
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) {
    return <NumberFlow value={seconds} locales="en-US" suffix="s" animated={!reduced} />;
  }
  return (
    <>
      <NumberFlow
        value={Math.floor(seconds / 60)}
        locales="en-US"
        suffix="m "
        animated={!reduced}
      />
      <NumberFlow value={seconds % 60} locales="en-US" suffix="s" animated={!reduced} />
    </>
  );
}

export function Change({ current, previous }: { current: number; previous: number }) {
  const change = percentChange(current, previous);
  if (change === null) return <span className={styles.changeNew}>New this period</span>;
  if (change === 0) return <span className={styles.kpiQuiet}>No change</span>;
  const rising = change > 0;
  return (
    <span className={rising ? styles.changeUp : styles.changeDown}>
      <svg viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <path
          d={
            rising
              ? "M2 8.5 5.1 5.4l2 2L10 4.5M6.9 4.5H10v3.1"
              : "M2 3.5 5.1 6.6l2-2L10 7.5M6.9 7.5H10V4.4"
          }
        />
      </svg>
      {rising ? "+" : ""}
      {change}%
    </span>
  );
}
