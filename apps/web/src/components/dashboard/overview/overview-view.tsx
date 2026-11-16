import Link from "next/link";
import type { DateRange, DateRangeKey } from "@/lib/date-range";
import type { OverviewData } from "@/lib/queries/overview";
import styles from "./overview.module.css";
import { OverviewChart } from "./overview-chart";
import { OverviewPanels } from "./overview-panels";

export type OverviewSite = {
  id: string;
  name: string;
  domain: string;
  timezone: string;
};

export function OverviewView({
  site,
  range,
  rangeKey,
  data,
  apiBasePath: _apiBasePath,
  routeBasePath,
}: {
  site: OverviewSite;
  range: DateRange;
  rangeKey: DateRangeKey;
  data: OverviewData;
  apiBasePath: string;
  routeBasePath?: string;
}) {
  const dashboardBasePath = routeBasePath ?? `/dashboard/${site.id}`;
  return (
    <div className={styles.page}>
      {data.hasData ? (
        <>
          <OverviewChart
            kpis={data.kpis}
            series={data.series ?? []}
            bucket={range.bucket}
            includesToday={rangeKey !== "yesterday"}
            currency={data.kpis?.revenueCurrency ?? null}
          />
          <OverviewPanels
            panels={data.panels}
            events={data.events}
            payments={data.recentPayments ?? []}
            siteId={site.id}
            rangeKey={rangeKey}
            routeBasePath={dashboardBasePath}
          />
        </>
      ) : (
        <section className={styles.emptyState}>
          <span className={styles.emptyIcon} aria-hidden="true">
            <TrailIcon />
          </span>
          <h2>Your analytics will start here</h2>
          <p>
            Add Revtrail to {site.domain} and this overview will fill with visitors, pageviews, and
            the paths people take.
          </p>
          <Link className={styles.installLink} href={`${dashboardBasePath}/settings?welcome=1`}>
            Install the tracker
            <ArrowIcon />
          </Link>
        </section>
      )}
    </div>
  );
}

function TrailIcon() {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path
        d="M5 24c6-.2 6.4-15 14-15 3 0 5 2.1 5 4.8 0 5.4-10.5 5.6-10.5 9.4 0 1.6 1.2 2.7 3 2.7 2.4 0 4-1.5 5.6-3.7"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <circle cx="5" cy="24" r="1.8" fill="currentColor" />
      <circle cx="24" cy="13.8" r="1.8" fill="currentColor" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M4.5 10h10M10.5 5.5 15 10l-4.5 4.5" />
    </svg>
  );
}
