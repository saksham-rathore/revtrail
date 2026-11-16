"use client";

import NumberFlow, { usePrefersReducedMotion } from "@number-flow/react";
import { motion } from "motion/react";
import { Change, Panel } from "@/components/dashboard/ui";
import { formatPercent } from "./format";
import styles from "./sources.module.css";

export type ShareSegment = { key: string; label: string; visitors: number; share: number };

export function ShareSummary({
  title,
  totalVisitors,
  totalSessions,
  change,
  segments,
}: {
  title: string;
  totalVisitors: number;
  totalSessions: number;
  change: number | null;
  segments: ShareSegment[];
}) {
  const reduced = usePrefersReducedMotion();
  return (
    <Panel
      label="Traffic summary"
      compact
      toolbar={<span className={styles.summaryTitle}>{title}</span>}
      className={styles.summaryPanel ?? ""}
    >
      <div className={styles.summaryBody}>
        <div className={styles.summaryNumbers}>
          <div>
            <span className={styles.summaryLabel}>Visitors</span>
            <strong className={styles.summaryValue}>
              <NumberFlow
                value={totalVisitors}
                locales="en-US"
                format={{ maximumFractionDigits: 0 }}
                animated={!reduced}
              />
            </strong>
            <Change value={change} />
          </div>
          <div>
            <span className={styles.summaryLabel}>Sessions</span>
            <strong className={styles.summaryValue}>
              <NumberFlow
                value={totalSessions}
                locales="en-US"
                format={{ maximumFractionDigits: 0 }}
                animated={!reduced}
              />
            </strong>
          </div>
        </div>
        <div className={styles.shareBar} role="img" aria-label={`${title} share of visitors`}>
          {segments.map((segment, index) => (
            <motion.span
              key={segment.key}
              className={styles.segment}
              data-index={index}
              data-other={segment.key === "__other" || undefined}
              title={`${segment.label}: ${formatPercent(segment.share)}`}
              style={{ flexGrow: Math.max(segment.share, 0.004), transformOrigin: "left" }}
              initial={reduced ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: reduced ? 0 : 0.5, delay: reduced ? 0 : index * 0.04 }}
            />
          ))}
        </div>
        <ul className={styles.legend}>
          {segments.map((segment, index) => (
            <li key={segment.key}>
              <i data-index={index} data-other={segment.key === "__other" || undefined} />
              <span className={styles.legendLabel}>{segment.label}</span>
              <span className={styles.legendValue}>{formatPercent(segment.share)}</span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}
