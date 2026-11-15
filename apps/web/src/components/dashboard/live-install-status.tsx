"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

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
  return (
    <div className="install-status" aria-live="polite">
      <div className="install-status-copy">
        {hasEvents ? (
          <span className="status-check">
            <CheckIcon />
          </span>
        ) : (
          <span className="status-wait-dot" />
        )}
        <div className="install-status-text">
          <strong className="install-status-title">
            {hasEvents ? "Receiving data" : "Waiting for the first event…"}
          </strong>
          <span className="install-status-detail">
            {hasEvents && status?.lastEventAt
              ? `Last event ${relativeAge(status.lastEventAt)} on ${status.lastPath ?? "/"}${status.eventsLast24h ? ` · ${status.eventsLast24h} in the last 24 hours` : ""}`
              : networkError
                ? "Couldn’t check yet. We’ll keep trying every few seconds."
                : "Open your site after installing the script to send a pageview."}
          </span>
        </div>
      </div>
      {hasEvents && (
        <Link className="dashboard-button dashboard-button-secondary" href={`/dashboard/${siteId}`}>
          Go to Overview
        </Link>
      )}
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

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="m3.5 8.2 2.8 2.8 6.2-6.2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
