"use client";

import { useEffect, useState } from "react";
import { ButtonLink, CheckIcon } from "@/components/dashboard/ui";
import styles from "./live-install-status.module.css";

type InstallStatus = {
  hasEvents: boolean;
  lastEventAt: string | null;
  lastPath: string | null;
  eventsLast24h: number;
};

export function LiveInstallStatus({ siteId }: { siteId: string }) {
  const [status, setStatus] = useState<InstallStatus | null>(null);
  const [networkError, setNetworkError] = useState(false);

  useEffect(() => {
    let active = true;
    let timer: number | undefined;

    async function poll() {
      try {
        const response = await fetch(`/api/sites/${siteId}/status`, { cache: "no-store" });
        if (!response.ok) throw new Error("Status request failed");
        const nextStatus = (await response.json()) as InstallStatus;
        if (!active) return;
        setStatus(nextStatus);
        setNetworkError(false);
        if (!nextStatus.hasEvents) timer = window.setTimeout(poll, 3000);
      } catch {
        if (!active) return;
        setNetworkError(true);
        timer = window.setTimeout(poll, 3000);
      }
    }

    void poll();
    return () => {
      active = false;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [siteId]);

  const hasEvents = status?.hasEvents ?? false;
  const detail =
    hasEvents && status?.lastEventAt
      ? `Last event ${relativeAge(status.lastEventAt)} on ${status.lastPath ?? "/"}${status.eventsLast24h ? ` · ${status.eventsLast24h} in the last 24 hours` : ""}`
      : networkError
        ? "Couldn’t check yet. We’ll keep trying every few seconds."
        : "Open your site after installing the script to send a pageview.";
  return (
    <InstallStatusView
      hasEvents={hasEvents}
      detail={detail}
      overviewHref={hasEvents ? `/dashboard/${siteId}` : undefined}
    />
  );
}

/** Presentational live-install indicator: pulsing while waiting, a check once data arrives. */
export function InstallStatusView({
  hasEvents,
  detail,
  overviewHref,
}: {
  hasEvents: boolean;
  detail: string;
  overviewHref?: string | undefined;
}) {
  return (
    <div className={styles.status} aria-live="polite" data-state={hasEvents ? "live" : "waiting"}>
      <div className={styles.copy}>
        <span className={styles.indicator} aria-hidden="true">
          {hasEvents ? <CheckIcon /> : <span className={styles.dot} />}
        </span>
        <div className={styles.text}>
          <strong>{hasEvents ? "Receiving data" : "Waiting for the first event…"}</strong>
          <span>{detail}</span>
        </div>
      </div>
      {overviewHref && <ButtonLink href={overviewHref}>Go to Overview</ButtonLink>}
    </div>
  );
}

function relativeAge(timestamp: string) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(timestamp).getTime()) / 1000));
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}
