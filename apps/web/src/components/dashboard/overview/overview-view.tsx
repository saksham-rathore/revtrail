import Link from "next/link";
import type { DateRange, DateRangeKey } from "@/lib/date-range";
import type { OverviewData } from "@/lib/queries/overview";
import styles from "./overview.module.css";
import { OverviewChart } from "./overview-chart";
import { OverviewLivePill } from "./overview-live-pill";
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
  apiBasePath,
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
      <header className={styles.heading}>
        <div>
          <h2>Overview</h2>
          <p>
            Traffic and engagement for {site.domain} · {range.label}
          </p>
        </div>
        <OverviewLivePill apiBasePath={apiBasePath} />
      </header>

      {data.hasData ? (
        <>
          <OverviewChart kpis={data.kpis} series={data.series} bucket={range.bucket} />
          <OverviewPanels
            panels={data.panels}
            events={data.events}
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
          <h3>Your analytics will start here</h3>
          <p>
            Add Revtrail to {site.domain} and this overview will fill with visitors, pageviews, and
            the paths people take.
          </p>
          <Link className={styles.installLink} href={`${dashboardBasePath}/settings?welcome=1`}>
            Install the tracker
            <span aria-hidden="true">→</span>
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
