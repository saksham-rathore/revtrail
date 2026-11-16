"use client";

import NumberFlow, { usePrefersReducedMotion } from "@number-flow/react";
import { useEffect, useState } from "react";
import styles from "./billing.module.css";

/** Starts at zero and settles on `target` after mount, so numbers and bars animate in. */
function useSettled(target: number) {
  const reduced = usePrefersReducedMotion();
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setSettled(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);
  return { reduced, value: settled || reduced ? target : 0 };
}

export function UsageMeter({ events, limit }: { events: number; limit: number }) {
  const percent = limit > 0 ? Math.min(100, (events / limit) * 100) : 0;
  const { reduced, value } = useSettled(events);
  const { value: fill } = useSettled(percent);
  const state = events >= limit ? "over" : percent >= 80 ? "near" : "ok";
  return (
    <div className={styles.meter} data-state={state}>
      <div className={styles.meterTop}>
        <div className={styles.meterValue}>
          <NumberFlow value={value} locales="en-US" animated={!reduced} />
          <span>/ {limit.toLocaleString("en-US")} events</span>
        </div>
        <span className={styles.meterPercent}>
          {state === "over" ? "Over limit" : state === "near" ? "Nearing limit" : "Within plan"}
          {" · "}
          <NumberFlow
            value={Math.round(percent)}
            locales="en-US"
            suffix="% used"
            animated={!reduced}
          />
        </span>
      </div>
      <div
        className={styles.progress}
        role="progressbar"
        aria-label="Monthly events used"
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={Math.min(events, limit)}
      >
        <span style={{ transform: `scaleX(${fill / 100})` }} data-reduced={reduced} />
      </div>
    </div>
  );
}

export function SiteUsage({
  sites,
}: {
  sites: { id: string; name: string; domain: string; events: number }[];
}) {
  const max = Math.max(1, ...sites.map((site) => site.events));
  const reduced = usePrefersReducedMotion();
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setSettled(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);
  return (
    <div className={styles.siteList}>
      {sites.map((site, index) => (
        <div className={styles.siteRow} key={site.id}>
          <span
            className={styles.siteBar}
            data-reduced={reduced}
            style={{
              transform: `scaleX(${settled || reduced ? site.events / max : 0})`,
              transitionDelay: reduced ? "0ms" : `${index * 40}ms`,
            }}
          />
          <span className={styles.siteName}>
            <strong>{site.name}</strong>
            <small>{site.domain}</small>
          </span>
          <strong className={styles.siteEvents}>
            <NumberFlow
              value={settled || reduced ? site.events : 0}
              locales="en-US"
              animated={!reduced}
            />
          </strong>
        </div>
      ))}
    </div>
  );
}
