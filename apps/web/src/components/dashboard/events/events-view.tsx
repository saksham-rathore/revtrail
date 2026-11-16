import Link from "next/link";
import { Badge, BarList, Columns, Panel } from "@/components/dashboard/ui";
import type { DateRange, DateRangeKey } from "@/lib/date-range";
import type { EventBucket, EventOverview, PropertyBreakdown } from "@/lib/queries/events";
import { CopyEventSnippet } from "./copy-event-snippet";
import { EventProperties } from "./event-properties";
import { EventsDetailChart } from "./events-detail-chart";
import { Change, EventsKpis } from "./events-kpis";
import styles from "./events-view.module.css";

type DashboardSite = { id: string; name: string; domain: string };

export function EventsView({
  site,
  range,
  rangeKey,
  overview,
  limit,
  selectedEventName,
  series,
  properties,
  routeBasePath,
}: {
  site: DashboardSite;
  range: DateRange;
  rangeKey: DateRangeKey;
  overview: EventOverview;
  limit: 10 | 50;
  selectedEventName: string | null;
  series: EventBucket[] | null;
  properties: PropertyBreakdown[];
  routeBasePath?: string;
}) {
  const siteBase = `${routeBasePath ?? `/dashboard/${site.id}`}/events`;
  const showMoreHref = eventHref(siteBase, rangeKey, selectedEventName, 50);
  const topEvent = overview.events[0] ?? null;
  const selected = overview.events.find((event) => event.name === selectedEventName) ?? null;

  return (
    <div className={styles.page}>
      <EventsKpis
        totalEvents={overview.totalEvents}
        previousTotalEvents={overview.previousTotalEvents}
        visitors={overview.uniqueVisitors}
        previousVisitors={overview.previousUniqueVisitors}
        topEvent={topEvent ? { name: topEvent.name, count: topEvent.count } : null}
        averageTimeOnPageMs={overview.averageTimeOnPageMs}
      />

      <div className={`${styles.eventsLayout}${selectedEventName ? ` ${styles.withDetail}` : ""}`}>
        {overview.events.length ? (
          <Panel
            variant="realtime"
            order={1}
            title="Custom events"
            end={
              <Columns labels={["Events", "Visitors", { full: "Conversion", short: "Conv." }]} />
            }
            bodyClassName={styles.listBody}
          >
            <BarList
              layout="realtime"
              kind="events"
              max={limit}
              empty="No custom events in this range."
              ariaLabel="Custom events, sorted by total events"
              items={overview.events.map((event) => ({
                key: event.name,
                label: event.name,
                value: event.count,
                extra: [
                  event.uniqueVisitors.toLocaleString("en-US"),
                  formatPercent(
                    overview.totalVisitors
                      ? (event.uniqueVisitors / overview.totalVisitors) * 100
                      : 0,
                  ),
                ],
                href: eventHref(siteBase, rangeKey, event.name, limit),
                selected: event.name === selectedEventName,
              }))}
            />
            {overview.hasMore && limit === 10 && (
              <Link className={styles.showMore} href={showMoreHref} scroll={false}>
                Show more events
              </Link>
            )}
          </Panel>
        ) : (
          <EmptyEvents />
        )}

        {selectedEventName && (
          <Panel
            variant="realtime"
            order={2}
            title={selectedEventName}
            label={`${selectedEventName} event details`}
            lead={
              selected ? (
                <Change current={selected.count} previous={selected.previousCount} />
              ) : null
            }
            end={
              <Link
                className={styles.closeDetail}
                href={eventHref(siteBase, rangeKey, null, limit)}
                scroll={false}
                aria-label="Close event details"
              >
                <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="m4 4 8 8M12 4l-8 8" />
                </svg>
              </Link>
            }
          >
            <div className={styles.detailBody}>
              <div className={styles.detailHeading}>
                <span>Event count</span>
                <Badge>{range.bucket === "hour" ? "By hour" : "By day"}</Badge>
              </div>
              {series?.length ? (
                <EventsDetailChart data={series} bucket={range.bucket} />
              ) : (
                <p className={styles.detailEmpty}>No activity in this range.</p>
              )}
              <div className={styles.propertiesHeading}>
                <h3>Properties</h3>
                <span>Top values</span>
              </div>
              <EventProperties properties={properties} eventName={selectedEventName} />
            </div>
          </Panel>
        )}
      </div>
    </div>
  );
}

function EmptyEvents() {
  return (
    <section className={styles.emptyState}>
      <span className={styles.emptyIcon} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 7h14M5 12h14M5 17h9" />
        </svg>
      </span>
      <h2>No custom events in this range</h2>
      <p>Track a meaningful action such as a signup or upgrade to see how visitors convert.</p>
      <div className={styles.codeSnippet}>
        <code>
          trail.track("signup", {"{"} plan: "pro" {"}"})
        </code>
        <CopyEventSnippet />
      </div>
      <Link href="/docs/events" className={styles.docsLink}>
        Read the events guide <span aria-hidden="true">↗</span>
      </Link>
    </section>
  );
}

function eventHref(
  base: string,
  range: DateRangeKey,
  event: string | null,
  limit: 10 | 50,
): string {
  const query = new URLSearchParams({ range });
  if (event) query.set("event", event);
  if (limit === 50) query.set("limit", "50");
  return `${base}?${query.toString()}`;
}

function formatPercent(value: number): string {
  return `${Number.isInteger(value) ? value : value.toFixed(1)}%`;
}
