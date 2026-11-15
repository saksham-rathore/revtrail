import Link from "next/link";
import type { DateRange, DateRangeKey } from "@/lib/date-range";
import { percentChange } from "@/lib/percent-change";
import type { EventBucket, EventOverview, PropertyBreakdown } from "@/lib/queries/events";
import { CopyEventSnippet } from "./copy-event-snippet";
import { EventsDetailChart } from "./events-detail-chart";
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

  return (
    <div className={styles.page}>
      <div className={styles.pageHeading}>
        <div>
          <h2>Events</h2>
          <p>Custom events and engagement for {range.label.toLowerCase()}.</p>
        </div>
      </div>

      <section className={styles.engagementSummary} aria-label="Engagement summary">
        <div>
          <span>Average time on page</span>
          <strong>{formatDuration(overview.averageTimeOnPageMs)}</strong>
        </div>
        <p>Calculated from engagement events during {range.label.toLowerCase()}.</p>
      </section>

      <div className={`${styles.eventsLayout}${selectedEventName ? ` ${styles.withDetail}` : ""}`}>
        <section className={styles.eventTableSection}>
          <div className={styles.sectionHeading}>
            <div>
              <h3>Custom events</h3>
              <p>Sorted by total events</p>
            </div>
            <span className={styles.rangeCaption}>{range.label}</span>
          </div>

          {overview.events.length ? (
            <>
              <div className={styles.tableScroll}>
                <table className={styles.eventTable}>
                  <thead>
                    <tr>
                      <th scope="col">Event</th>
                      <th scope="col">Total</th>
                      <th scope="col">Unique visitors</th>
                      <th scope="col">Conversion rate</th>
                      <th scope="col">Change</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.events.map((event) => {
                      const selected = event.name === selectedEventName;
                      const change = percentChange(event.count, event.previousCount);
                      const conversionRate = overview.totalVisitors
                        ? (event.uniqueVisitors / overview.totalVisitors) * 100
                        : 0;
                      return (
                        <tr key={event.name} className={selected ? styles.selectedRow : undefined}>
                          <td>
                            <Link
                              className={styles.eventNameLink}
                              href={eventHref(siteBase, rangeKey, event.name, limit)}
                              scroll={false}
                            >
                              {event.name}
                            </Link>
                          </td>
                          <td>{event.count.toLocaleString()}</td>
                          <td>{event.uniqueVisitors.toLocaleString()}</td>
                          <td>{formatPercent(conversionRate)}</td>
                          <td>
                            <Change value={change} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {overview.hasMore && limit === 10 && (
                <Link className={styles.showMore} href={showMoreHref} scroll={false}>
                  Show more
                </Link>
              )}
            </>
          ) : (
            <div className={styles.emptyState}>
              <h4>No custom events in this range</h4>
              <p>
                Track a meaningful action such as a signup or upgrade to see how visitors convert.
              </p>
              <div className={styles.codeSnippet}>
                <code>
                  trail.track("signup", {"{"} plan: "pro" {"}"})
                </code>
                <CopyEventSnippet />
              </div>
              <Link href="/docs/events" className={styles.docsLink}>
                Read the events guide <span aria-hidden="true">↗</span>
              </Link>
            </div>
          )}
        </section>

        {selectedEventName && (
          <aside className={styles.detailPanel} aria-label={`${selectedEventName} event details`}>
            <div className={styles.detailHeading}>
              <div>
                <h3>{selectedEventName}</h3>
                <p>Event activity and properties</p>
              </div>
              <Link
                className={styles.closeDetail}
                href={eventHref(siteBase, rangeKey, null, limit)}
                scroll={false}
                aria-label="Close event details"
              >
                ×
              </Link>
            </div>
            <div className={styles.detailChartHeading}>
              <span>Event count</span>
              <span>{range.bucket === "hour" ? "By hour" : "By day"}</span>
            </div>
            {series?.length ? (
              <EventsDetailChart data={series} bucket={range.bucket} />
            ) : (
              <p className={styles.detailEmpty}>No activity in this range.</p>
            )}
            <section className={styles.propertiesSection}>
              <div className={styles.propertiesHeading}>
                <h4>Properties</h4>
                <span>Top values</span>
              </div>
              {properties.length ? (
                <div className={styles.propertiesList}>
                  {properties.map((property) => (
                    <div className={styles.propertyGroup} key={property.key}>
                      <h5>{property.key}</h5>
                      <ol>
                        {property.values.map(({ value, count }) => (
                          <li key={value}>
                            <span title={value}>{value || <em>Empty value</em>}</span>
                            <strong>{count.toLocaleString()}</strong>
                          </li>
                        ))}
                      </ol>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={styles.detailEmpty}>No properties were sent with this event.</p>
              )}
            </section>
          </aside>
        )}
      </div>
    </div>
  );
}

function Change({ value }: { value: number | null }) {
  if (value === null) return <span className={styles.changeNew}>New</span>;
  if (value === 0) return <span className={styles.changeNeutral}>0%</span>;
  const positive = value > 0;
  return (
    <span className={positive ? styles.changeUp : styles.changeDown}>
      <svg viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <path
          d={
            positive
              ? "M2 8.5 5.1 5.4l2 2L10 4.5M6.9 4.5H10v3.1"
              : "M2 3.5 5.1 6.6l2-2L10 7.5M6.9 7.5H10V4.4"
          }
        />
      </svg>
      {Math.abs(value)}%
    </span>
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

function formatDuration(milliseconds: number | null): string {
  if (milliseconds === null) return "—";
  const seconds = milliseconds / 1000;
  if (seconds < 60) return `${seconds < 10 ? seconds.toFixed(1) : Math.round(seconds)}s`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes}m ${Math.round(seconds % 60)}s`;
}
