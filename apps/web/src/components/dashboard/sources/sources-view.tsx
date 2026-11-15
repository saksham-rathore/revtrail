import Link from "next/link";
import type { DateRange } from "@/lib/date-range";
import type { LandingPageItem, SourceReport, SourceReportItem } from "@/lib/queries/sources";
import { formatPercentChange, type UtmField } from "@/lib/sources";
import { SourceAvatar } from "./source-avatar";
import styles from "./sources.module.css";

export type SourcesTab = "channels" | "referrers" | "utm" | "ai_assistants";
type SourcesSite = { id: string; name: string; domain: string };

const TABS: { key: SourcesTab; label: string }[] = [
  { key: "channels", label: "Channels" },
  { key: "referrers", label: "Referrers" },
  { key: "utm", label: "UTM" },
  { key: "ai_assistants", label: "AI assistants" },
];

const UTM_FIELDS: { key: UtmField; label: string }[] = [
  { key: "source", label: "Source" },
  { key: "medium", label: "Medium" },
  { key: "campaign", label: "Campaign" },
  { key: "term", label: "Term" },
  { key: "content", label: "Content" },
];

export function SourcesView({
  site,
  range,
  tab,
  utmField,
  referrer,
  limit,
  report,
  landingPages,
  landingPagesHaveMore,
  routeBasePath,
}: {
  site: SourcesSite;
  range: DateRange;
  tab: SourcesTab;
  utmField: UtmField;
  referrer: string | null;
  limit: 10 | 50;
  report: SourceReport;
  landingPages: LandingPageItem[];
  landingPagesHaveMore: boolean;
  routeBasePath?: string;
}) {
  const basePath = `${routeBasePath ?? `/dashboard/${site.id}`}/sources`;
  const period = new URLSearchParams({ range: rangeKey(range), tab });
  if (tab === "utm") period.set("utm", utmField);

  const empty = report.totalVisitors === 0;

  return (
    <section className={styles.page} aria-label="Traffic sources">
      <header className={styles.heading}>
        <div>
          <h2>Where visitors come from</h2>
          <p>See which channels and referrers brought people to {site.name}.</p>
        </div>
        <div className={styles.periodNote}>{range.label}</div>
      </header>

      <nav className={styles.tabs} aria-label="Source reports">
        {TABS.map((item) => {
          const params = new URLSearchParams({ range: rangeKey(range), tab: item.key });
          if (item.key === "utm") params.set("utm", utmField);
          return (
            <Link
              key={item.key}
              href={`${basePath}?${params.toString()}`}
              className={styles.tab}
              aria-current={tab === item.key ? "page" : undefined}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      {tab === "utm" && (
        <nav className={styles.subtabs} aria-label="UTM dimension">
          {UTM_FIELDS.map((field) => {
            const params = new URLSearchParams({ range: rangeKey(range), tab, utm: field.key });
            return (
              <Link
                key={field.key}
                href={`${basePath}?${params.toString()}`}
                className={styles.subtab}
                aria-current={utmField === field.key ? "page" : undefined}
              >
                {field.label}
              </Link>
            );
          })}
        </nav>
      )}

      {empty ? (
        <EmptyState
          installHref={`${routeBasePath ?? `/dashboard/${site.id}`}/settings?welcome=1`}
        />
      ) : (
        <>
          <section className={styles.report} aria-label={`${tabLabel(tab)} report`}>
            <div className={styles.reportHeader}>
              <div>
                <h3>{reportTitle(tab, utmField)}</h3>
                <p>
                  {formatNumber(report.totalVisitors)} visitors ·{" "}
                  {formatNumber(report.totalSessions)} sessions
                </p>
              </div>
              {report.hasMore && limit === 10 ? (
                <Link
                  className={styles.moreLink}
                  href={withParams(basePath, period, { limit: "50", referrer })}
                >
                  Show all
                </Link>
              ) : limit === 50 ? (
                <Link
                  className={styles.moreLink}
                  href={withParams(basePath, period, { limit: null, referrer })}
                >
                  Show top 10
                </Link>
              ) : null}
            </div>

            <div className={styles.tableScroll}>
              <table className={`${styles.table} ${styles.sourceTable}`}>
                <thead>
                  <tr>
                    <th scope="col">Source</th>
                    <th scope="col">Visitors</th>
                    <th scope="col">Sessions</th>
                    <th scope="col">Bounce rate</th>
                    <th scope="col">Avg. duration</th>
                    <th scope="col">Visitor share</th>
                    <th scope="col">Change</th>
                    <th scope="col">
                      Revenue{report.revenueCurrency ? ` (${report.revenueCurrency})` : ""}
                    </th>
                    <th scope="col">Paying customers</th>
                  </tr>
                </thead>
                <tbody>
                  {report.items.map((item) => (
                    <SourceRow
                      key={item.key}
                      item={item}
                      tab={tab}
                      selected={referrer === item.key}
                      basePath={basePath}
                      period={period}
                      limit={limit}
                      revenueCurrency={report.revenueCurrency}
                    />
                  ))}
                </tbody>
              </table>
              {report.items.length === 0 && (
                <div className={styles.noRows}>
                  <strong>No AI assistant visits in this range</strong>
                  <span>When an AI assistant sends a visitor, it will appear here.</span>
                </div>
              )}
            </div>
          </section>

          {tab === "referrers" && referrer && (
            <LandingPages
              basePath={basePath}
              period={period}
              referrer={referrer}
              items={landingPages}
              haveMore={landingPagesHaveMore}
              limit={limit}
            />
          )}
        </>
      )}
    </section>
  );
}

function SourceRow({
  item,
  tab,
  selected,
  basePath,
  period,
  limit,
  revenueCurrency,
}: {
  item: SourceReportItem;
  tab: SourcesTab;
  selected: boolean;
  basePath: string;
  period: URLSearchParams;
  limit: 10 | 50;
  revenueCurrency: string | null;
}) {
  const href = withParams(basePath, period, {
    limit: limit === 50 ? "50" : null,
    referrer: item.key,
    includeReferrer: tab === "referrers",
  });

  return (
    <tr className={selected ? styles.selectedRow : undefined}>
      <th className={styles.sourceCell} scope="row">
        {tab === "referrers" ? (
          <Link
            className={styles.sourceLink}
            href={href}
            aria-label={`Show landing pages for ${item.name}`}
          >
            <SourceAvatar label={item.name} host={item.host} />
            <span>{item.name}</span>
          </Link>
        ) : (
          <span className={styles.sourceName}>
            <SourceAvatar label={item.name} host={item.host} />
            <span>{item.name}</span>
          </span>
        )}
      </th>
      <td>{formatNumber(item.visitors)}</td>
      <td>{formatNumber(item.sessions)}</td>
      <td>{item.bounceRate === null ? "—" : formatPercent(item.bounceRate)}</td>
      <td>{formatDuration(item.avgSessionDurationMs)}</td>
      <td>
        <div className={styles.shareCell}>
          <span className={styles.shareBar} aria-hidden="true">
            <span style={{ width: `${Math.min(100, Math.max(0, item.visitorShare * 100))}%` }} />
          </span>
          <span>{formatPercent(item.visitorShare)}</span>
        </div>
      </td>
      <td>
        <span className={changeClass(item.visitorChange)}>
          {formatPercentChange(item.visitorChange)}
        </span>
        <span className={styles.changeCaption}>visitors</span>
      </td>
      <td>{formatMinorMoney(item.revenue, revenueCurrency)}</td>
      <td>{formatNumber(item.payingCustomers)}</td>
    </tr>
  );
}

function LandingPages({
  basePath,
  period,
  referrer,
  items,
  haveMore,
  limit,
}: {
  basePath: string;
  period: URLSearchParams;
  referrer: string;
  items: LandingPageItem[];
  haveMore: boolean;
  limit: 10 | 50;
}) {
  return (
    <section className={styles.landingPages} aria-label="Landing pages">
      <div className={styles.reportHeader}>
        <div>
          <h3>Landing pages from {referrer === "direct" ? "Direct" : referrer}</h3>
          <p>First page visited in each session</p>
        </div>
        <Link className={styles.clearFilter} href={`${basePath}?${period.toString()}`}>
          Clear filter
        </Link>
      </div>
      {items.length > 0 ? (
        <div className={styles.tableScroll}>
          <table className={`${styles.table} ${styles.landingTable}`}>
            <thead>
              <tr>
                <th scope="col">Landing page</th>
                <th scope="col">Visitors</th>
                <th scope="col">Sessions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.path}>
                  <th scope="row" className={styles.pathCell}>
                    {item.path}
                  </th>
                  <td>{formatNumber(item.visitors)}</td>
                  <td>{formatNumber(item.sessions)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className={styles.landingEmpty}>
          No landing pages for this referrer in the selected range.
        </p>
      )}
      {haveMore && limit === 10 && (
        <Link
          className={styles.moreLink}
          href={withParams(basePath, period, { limit: "50", referrer })}
        >
          Show all landing pages
        </Link>
      )}
      {limit === 50 && items.length > 10 && (
        <Link
          className={styles.moreLink}
          href={withParams(basePath, period, { limit: null, referrer })}
        >
          Show top 10
        </Link>
      )}
    </section>
  );
}

function EmptyState({ installHref }: { installHref: string }) {
  return (
    <section className={styles.emptyState}>
      <div className={styles.emptyMark} aria-hidden="true">
        <TrailIcon />
      </div>
      <h3>No visits yet</h3>
      <p>
        Once your tracker is installed, this report will show which channels bring people to your
        site.
      </p>
      <Link className={styles.installLink} href={installHref}>
        Install the tracker
      </Link>
    </section>
  );
}

function TrailIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 18c4.2-.2 4.8-11.8 10.5-11.8 2.2 0 3.8 1.6 3.8 3.8 0 4.2-7.5 4.4-7.5 7.5 0 1.3 1 2.1 2.2 2.1 1.8 0 3-1.2 4.2-2.8"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="4" cy="18" r="1.5" fill="currentColor" />
      <circle cx="18.3" cy="9.7" r="1.5" fill="currentColor" />
    </svg>
  );
}

function reportTitle(tab: SourcesTab, field: UtmField) {
  if (tab === "channels") return "Visits by channel";
  if (tab === "referrers") return "Visits by referrer";
  if (tab === "ai_assistants") return "AI assistant referrals";
  const label = UTM_FIELDS.find((item) => item.key === field)?.label.toLowerCase() ?? "source";
  return `Visits by UTM ${label}`;
}

function tabLabel(tab: SourcesTab) {
  return TABS.find((item) => item.key === tab)?.label ?? "Sources";
}

function withParams(
  basePath: string,
  current: URLSearchParams,
  options: { limit?: string | null; referrer?: string | null; includeReferrer?: boolean },
) {
  const params = new URLSearchParams(current);
  if (options.limit === null || options.limit === undefined) params.delete("limit");
  else params.set("limit", options.limit);
  if ((options.includeReferrer ?? Boolean(options.referrer)) && options.referrer)
    params.set("ref", options.referrer);
  else params.delete("ref");
  return `${basePath}?${params.toString()}`;
}

function rangeKey(range: DateRange): string {
  // The dashboard range selector owns the URL value; infer the matching key from the range's label here.
  const values: Record<string, string> = {
    Today: "today",
    Yesterday: "yesterday",
    "Last 7 days": "7d",
    "Last 30 days": "30d",
    "Last 90 days": "90d",
  };
  return values[range.label] ?? "7d";
}

function changeClass(value: number | null) {
  if (value === null || value === 0) return styles.changeNeutral;
  return value > 0 ? styles.changePositive : styles.changeNegative;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatMinorMoney(amount: number, currency: string | null) {
  if (!currency) return "—";
  try {
    const format = new Intl.NumberFormat(undefined, { style: "currency", currency });
    const digits = format.resolvedOptions().maximumFractionDigits ?? 2;
    return format.format(amount / 10 ** digits);
  } catch {
    return `${amount} ${currency}`;
  }
}

function formatPercent(value: number) {
  const percent = value * 100;
  return `${percent < 10 && percent % 1 !== 0 ? percent.toFixed(1) : Math.round(percent)}%`;
}

function formatDuration(milliseconds: number | null) {
  if (milliseconds === null) return "—";
  const seconds = Math.max(0, Math.round(milliseconds / 1000));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  if (minutes < 60)
    return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
}
