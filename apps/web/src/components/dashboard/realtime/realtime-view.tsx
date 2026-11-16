"use client";

import NumberFlow, { usePrefersReducedMotion } from "@number-flow/react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatMoney } from "@/components/dashboard/sources/format";
import { Badge, BarList, Columns, Panel, SourceIcon } from "@/components/dashboard/ui";
import { flagEmoji } from "@/lib/flag-emoji";
import type { RealtimeEventType, RealtimeSnapshot } from "@/lib/queries/realtime";
import { RealtimeMap } from "./realtime-map";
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
  const [now, setNow] = useState(() => Date.parse(initialData.updatedAt));
  const [error, setError] = useState<string | null>(null);
  const [highlightedIds, setHighlightedIds] = useState<Set<string>>(() => new Set());
  const knownEventIds = useRef(new Set(initialData.events.map((event) => event.id)));
  const reduced = usePrefersReducedMotion();
  const firstRender = useRef(true);

  useEffect(() => {
    firstRender.current = false;
  }, []);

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
    setNow(Date.now());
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
  const online = snapshot.onlineVisitors;

  return (
    <div className={styles.page}>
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
          <div className={styles.quietCopy}>
            <h2>No one is here right now</h2>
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

      <Panel
        variant="realtime"
        order={0}
        title="Right now"
        label="Current activity"
        lead={
          <span className={styles.livePill}>
            <span className={styles.liveDot} aria-hidden="true" />
            Live
          </span>
        }
        end={
          <span aria-live="polite" className={styles.updated}>
            Updated {updatedAgo(updatedAt, now)}
          </span>
        }
      >
        <div className={styles.hero}>
          <div className={styles.visitorMetric}>
            <NumberFlow
              className={styles.metricNumber}
              value={online}
              locales="en-US"
              animated={!reduced}
              aria-label={`${online} online now`}
            />
            <div className={styles.metricCopy}>
              <h3>{online === 1 ? "visitor online now" : "visitors online now"}</h3>
              <p>
                <NumberFlow value={snapshot.pageviews} locales="en-US" animated={!reduced} />{" "}
                {snapshot.pageviews === 1 ? "pageview" : "pageviews"} in the last 30 minutes
              </p>
            </div>
          </div>
          <div className={styles.chartWrap}>
            <div className={styles.chartCaption}>
              <span>Pageviews per minute</span>
              <span>Last 30 min</span>
            </div>
            <div
              className={styles.minuteChart}
              role="img"
              aria-label="Pageviews per minute over the last 30 minutes"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={snapshot.pageviewMinutes}
                  margin={{ top: 6, right: 14, bottom: 0, left: 14 }}
                  barCategoryGap={3}
                >
                  <CartesianGrid
                    vertical={false}
                    stroke="var(--chart-grid)"
                    strokeDasharray="3 4"
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    interval={4}
                  />
                  <YAxis
                    hide
                    allowDecimals={false}
                    domain={[0, (max: number) => Math.max(max, 3)]}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--surface-hover)", radius: 4 }}
                    content={<MinuteTooltip />}
                    wrapperStyle={{ outline: "none" }}
                  />
                  <Bar
                    dataKey="count"
                    fill="var(--accent)"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={14}
                    isAnimationActive={firstRender.current && !reduced}
                    animationDuration={400}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </Panel>

      <div className={styles.twoUp}>
        <Panel
          variant="realtime"
          order={1}
          title="Visitors by location"
          end={
            snapshot.countries.length ? (
              <Badge>
                {snapshot.countries.length}{" "}
                {snapshot.countries.length === 1 ? "country" : "countries"}
              </Badge>
            ) : null
          }
          bodyClassName={styles.mapBody}
        >
          <RealtimeMap countries={snapshot.countries} />
        </Panel>
        <Panel order={2} title="Countries" end={<Columns labels={["Visitors"]} />}>
          <BarList
            layout="realtime"
            kind="pages"
            empty="Countries will appear as visitors arrive."
            items={snapshot.countries.map((country) => ({
              key: country.code,
              label: country.name,
              value: country.visitors,
              icon: (
                <span className={styles.flag} role="img" aria-label={`${country.name} flag`}>
                  {flagEmoji(country.code)}
                </span>
              ),
            }))}
          />
        </Panel>
      </div>

      <div className={styles.twoUp}>
        <Panel
          variant="realtime"
          order={3}
          title="Top pages"
          end={<Columns labels={[{ full: "Pageviews", short: "Views" }]} />}
        >
          <BarList
            layout="realtime"
            kind="pages"
            empty="Pages will appear as visitors browse."
            items={snapshot.topPages.map(({ path, count }) => ({
              key: path,
              label: path,
              value: count,
            }))}
          />
        </Panel>
        <Panel order={4} title="Sources" end={<Columns labels={["Visitors"]} />}>
          <BarList
            layout="realtime"
            kind="sources"
            empty="Sources will appear when visitors arrive."
            items={snapshot.topSources.map(({ source, visitors }) => ({
              key: source,
              label: source,
              value: visitors,
              icon: <SourceIcon source={source} compact />,
            }))}
          />
        </Panel>
      </div>

      <Panel
        variant="realtime"
        order={5}
        title="Live feed"
        end={
          <span>
            {snapshot.events.length
              ? `Latest ${snapshot.events.length} events`
              : "Waiting for activity"}
          </span>
        }
        bodyClassName={styles.feedBody}
      >
        {snapshot.events.length ? (
          <ol className={styles.feedList} aria-live="polite">
            <AnimatePresence initial={false}>
              {snapshot.events.map((event) => (
                <motion.li
                  key={event.id}
                  className={styles.feedItem}
                  initial={reduced ? false : { opacity: 0, height: 0, y: -8 }}
                  animate={{ opacity: 1, height: "auto", y: 0 }}
                  transition={{ duration: reduced ? 0 : 0.3, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div
                    className={`${styles.feedRow}${highlightedIds.has(event.id) ? ` ${styles.newEvent}` : ""}`}
                  >
                    <span
                      className={styles.eventTypeIcon}
                      data-type={event.type}
                      title={event.type}
                    >
                      <EventTypeIcon type={event.type} />
                    </span>
                    <div className={styles.eventDetails}>
                      <div className={styles.eventPathLine}>
                        <span className={styles.eventPath}>{event.path || "/"}</span>
                        {event.type === "custom" && event.name && (
                          <Badge tone="accent">{event.name}</Badge>
                        )}
                        {event.type === "revenue" ? (
                          event.amount !== null ? (
                            <>
                              <Badge size="compact" tone={event.amount < 0 ? "danger" : "success"}>
                                {event.amount < 0 || event.name?.toLowerCase() === "refund"
                                  ? "Refund"
                                  : "Payment"}
                              </Badge>
                              <strong
                                className={styles.eventAmount}
                                data-refund={
                                  event.amount < 0 ||
                                  event.name?.toLowerCase() === "refund" ||
                                  undefined
                                }
                              >
                                {event.amount < 0 ? "−" : "+"}
                                {formatMoney(Math.abs(event.amount), event.currency)}
                              </strong>
                            </>
                          ) : (
                            <Badge>{eventTypeLabel(event.type)}</Badge>
                          )
                        ) : event.type !== "custom" ? (
                          <Badge>{eventTypeLabel(event.type)}</Badge>
                        ) : null}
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
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ol>
        ) : (
          <p className={styles.feedEmpty}>
            Events will appear here as visitors browse {site.domain}.
          </p>
        )}
      </Panel>
    </div>
  );
}

function MinuteTooltip({
  active,
  label,
  payload,
}: {
  active?: boolean;
  label?: string | number;
  payload?: Array<{ value?: number | string }>;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className={styles.chartTooltip}>
      <strong>{label}</strong>
      <span>{Number(payload[0]?.value ?? 0)} pageviews</span>
    </div>
  );
}

function eventTypeLabel(type: RealtimeEventType): string {
  const labels: Record<RealtimeEventType, string> = {
    pageview: "Pageview",
    custom: "Custom event",
    engagement: "Engagement",
    identify: "Identify",
    revenue: "Revenue",
    other: "Other",
  };
  return labels[type];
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
