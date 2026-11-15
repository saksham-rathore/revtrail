"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { flagEmoji } from "@/lib/flag-emoji";
import type { RealtimeSnapshot } from "@/lib/queries/realtime";
import styles from "./realtime-view.module.css";

type DashboardSite = { id: string; name: string; domain: string; timezone: string };

export function RealtimeView({
  site,
  initialData,
  apiBasePath,
  routeBasePath,
}: {
  site: DashboardSite;
  initialData: RealtimeSnapshot;
  apiBasePath: string;
  routeBasePath?: string;
}) {
  const [snapshot, setSnapshot] = useState(initialData);
  const [updatedAt, setUpdatedAt] = useState(Date.parse(initialData.updatedAt));
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState<string | null>(null);
  const [highlightedIds, setHighlightedIds] = useState<Set<string>>(() => new Set());
  const knownEventIds = useRef(new Set(initialData.events.map((event) => event.id)));

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(apiBasePath, { cache: "no-store" });
      if (!response.ok) throw new Error("Realtime data could not be refreshed.");
      const next = (await response.json()) as RealtimeSnapshot;
      const nextIds = new Set(next.events.map((event) => event.id));
      const arrivals = [...nextIds].filter((id) => !knownEventIds.current.has(id));
      knownEventIds.current = nextIds;
      setSnapshot(next);
      setUpdatedAt(Date.parse(next.updatedAt));
      setError(null);
      if (arrivals.length) {
        setHighlightedIds(new Set(arrivals));
        window.setTimeout(() => setHighlightedIds(new Set()), 1_800);
      }
    } catch {
      setError("Live data could not be refreshed. Retrying shortly.");
    }
  }, [apiBasePath]);

  useEffect(() => {
    const poll = window.setInterval(() => {
      if (!document.hidden) void refresh();
    }, 5_000);
    const clock = window.setInterval(() => setNow(Date.now()), 1_000);
    const onVisibilityChange = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.clearInterval(poll);
      window.clearInterval(clock);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [refresh]);

  const installHref = `${routeBasePath ?? `/dashboard/${site.id}`}/settings?welcome=1`;
  const quiet = snapshot.events.length === 0;

  return (
    <div className={styles.page}>
      <div className={styles.pageHeading}>
        <div>
          <h2>Live activity</h2>
          <p>Visitors and events from the last 30 minutes.</p>
        </div>
        <div className={styles.connectionStatus} aria-live="polite">
          <span className={styles.liveDot} />
          <span>Updated {updatedAgo(updatedAt, now)}</span>
        </div>
      </div>

      {error && (
        <p className={styles.errorMessage} role="status">
          {error}
        </p>
      )}

      {quiet && (
        <section className={styles.quietState}>
          <span className={styles.quietGlyph} aria-hidden="true">
            <SignalIcon />
          </span>
          <div>
            <h3>No one is here right now</h3>
            <p>
              Last event:{" "}
              {snapshot.lastEventAt ? (
                <time
                  dateTime={snapshot.lastEventAt}
                  title={formatExactTime(snapshot.lastEventAt, site.timezone)}
                >
                  {relativeTime(Date.parse(snapshot.lastEventAt), now)}
                </time>
              ) : (
                "No events recorded yet."
              )}
            </p>
          </div>
          <Link href={installHref} className={styles.installLink}>
            Install the tracker
          </Link>
        </section>
      )}

      <section className={styles.activityOverview} aria-label="Current activity">
        <div className={styles.visitorMetric}>
          <span className={styles.metricNumber}>{snapshot.onlineVisitors}</span>
          <div>
            <h3>{snapshot.onlineVisitors === 1 ? "visitor online" : "visitors online"}</h3>
            <p>{snapshot.pageviews} pageviews in the last 30 minutes</p>
          </div>
        </div>
        <div className={styles.chartWrap}>
          <div className={styles.chartHeading}>
            <h3>Pageviews per minute</h3>
            <span>Last 30 min</span>
          </div>
          <div className={styles.minuteChart}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={snapshot.pageviewMinutes}
                margin={{ top: 8, right: 3, bottom: 0, left: -20 }}
              >
                <CartesianGrid vertical={false} stroke="var(--dash-soft-border)" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "var(--dash-muted)", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  interval={5}
                  minTickGap={14}
                />
                <YAxis hide allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: "var(--dash-sidebar)" }}
                  contentStyle={{
                    background: "var(--dash-panel)",
                    borderColor: "var(--dash-border)",
                    borderRadius: 8,
                    color: "var(--dash-ink)",
                    fontSize: 12,
                  }}
                  formatter={(value) => [Number(value ?? 0), "Pageviews"]}
                  labelFormatter={(label) => `${label}`}
                />
                <Bar
                  dataKey="count"
                  fill="var(--dash-accent)"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={13}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <section className={styles.breakdownGrid} aria-label="Live visitor breakdowns">
        <RankedList
          title="Top pages"
          metric="pageviews"
          entries={snapshot.topPages.map(({ path, count }) => ({ label: path, count }))}
        />
        <RankedList
          title="Top sources"
          metric="visitors"
          entries={snapshot.topSources.map(({ source, visitors }) => ({
            label: source,
            count: visitors,
          }))}
        />
        <section className={styles.listSection}>
          <div className={styles.listHeading}>
            <h3>Countries</h3>
            <span>visitors</span>
          </div>
          {snapshot.countries.length ? (
            <ol className={styles.rankedList}>
              {snapshot.countries.map((country) => (
                <li key={country.code}>
                  <span className={styles.countryLabel}>
                    <span
                      className={styles.countryFlag}
                      role="img"
                      aria-label={`${country.name} flag`}
                    >
                      {flagEmoji(country.code)}
                    </span>
                    <span className={styles.truncate}>{country.name}</span>
                  </span>
                  <span className={styles.rowCount}>{country.visitors}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className={styles.listEmpty}>No countries yet</p>
          )}
        </section>
      </section>

      <section className={styles.feedSection}>
        <div className={styles.feedHeading}>
          <h3>Live feed</h3>
          <span>
            {snapshot.events.length
              ? `Latest ${snapshot.events.length} events`
              : "Waiting for activity"}
          </span>
        </div>
        {snapshot.events.length ? (
          <ol className={styles.feedList} aria-live="polite">
            {snapshot.events.map((event) => (
              <li
                className={`${styles.feedRow}${highlightedIds.has(event.id) ? ` ${styles.newEvent}` : ""}`}
                key={event.id}
              >
                <span className={styles.eventTypeIcon} title={event.type}>
                  <EventTypeIcon type={event.type} />
                </span>
                <div className={styles.eventDetails}>
                  <div className={styles.eventPathLine}>
                    <span className={styles.eventPath}>{event.path || "/"}</span>
                    {event.type === "custom" && event.name && (
                      <span className={styles.eventName}>{event.name}</span>
                    )}
                  </div>
                  <span className={styles.eventDevice}>
                    <DeviceIcon device={event.device} />
                    {event.browser || deviceLabel(event.device)}
                  </span>
                </div>
                <span className={styles.eventCountry}>
                  {event.country ? (
                    <span role="img" aria-label={`${countryLabel(event.country)} flag`}>
                      {flagEmoji(event.country)}
                    </span>
                  ) : null}
                </span>
                <time
                  className={styles.eventTime}
                  dateTime={event.ts}
                  title={formatExactTime(event.ts, site.timezone)}
                >
                  {relativeTime(Date.parse(event.ts), now)}
                </time>
              </li>
            ))}
          </ol>
        ) : (
          <p className={styles.feedEmpty}>
            Events will appear here as visitors browse {site.domain}.
          </p>
        )}
      </section>
    </div>
  );
}

function RankedList({
  title,
  metric,
  entries,
}: {
  title: string;
  metric: string;
  entries: { label: string; count: number }[];
}) {
  return (
    <section className={styles.listSection}>
      <div className={styles.listHeading}>
        <h3>{title}</h3>
        <span>{metric}</span>
      </div>
      {entries.length ? (
        <ol className={styles.rankedList}>
          {entries.map((entry) => (
            <li key={entry.label}>
              <span className={styles.truncate} title={entry.label}>
                {entry.label}
              </span>
              <span className={styles.rowCount}>{entry.count}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className={styles.listEmpty}>No {title.toLowerCase()} yet</p>
      )}
    </section>
  );
}

function relativeTime(timestamp: number, now: number): string {
  const seconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}

function updatedAgo(timestamp: number, now: number): string {
  const seconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (seconds === 0) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  return relativeTime(timestamp, now);
}

function formatExactTime(value: string, timezone: string): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "medium",
    timeZone: timezone,
  }).format(new Date(value));
}

function deviceLabel(device: string | null): string {
  return device ? `${device[0]?.toUpperCase()}${device.slice(1)}` : "Unknown device";
}

function countryLabel(code: string): string {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

function EventTypeIcon({ type }: { type: string }) {
  if (type === "custom")
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="6.7" />
        <path d="M10 6.4v3.8l2.6 1.7" />
      </svg>
    );
  if (type === "engagement")
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M3 10h3l2-5 4 10 2-5h3" />
      </svg>
    );
  if (type === "identify")
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="10" cy="6.7" r="2.5" />
        <path d="M4.8 16c.5-2.5 2.4-3.8 5.2-3.8s4.7 1.3 5.2 3.8" />
      </svg>
    );
  if (type === "revenue")
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M10 3.2v13.6M13.3 6.2c-.5-.8-1.6-1.2-3.1-1.2-1.8 0-3 .8-3 2s1 1.9 3 2.3 3.3 1.1 3.3 2.5-1.3 2.3-3.3 2.3c-1.5 0-2.7-.5-3.4-1.4" />
      </svg>
    );
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="4" y="3.6" width="12" height="12.8" rx="2" />
      <path d="M7 7.2h6M7 10h6M7 12.8h3.5" />
    </svg>
  );
}

function DeviceIcon({ device }: { device: string | null }) {
  if (device === "mobile")
    return (
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <rect x="4.3" y="1.7" width="7.4" height="12.6" rx="1.6" />
        <path d="M7 11.8h2" />
      </svg>
    );
  if (device === "tablet")
    return (
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <rect x="2.8" y="1.6" width="10.4" height="12.8" rx="1.6" />
        <path d="M7 12h2" />
      </svg>
    );
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="1.7" y="2.5" width="12.6" height="8.8" rx="1.2" />
      <path d="M5.4 14h5.2M8 11.3V14" />
    </svg>
  );
}

function SignalIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3 12h4l2.2-5.5L13.5 18l2.1-6H21"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
