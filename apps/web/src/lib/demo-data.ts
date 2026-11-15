import { unstable_cache } from "next/cache";
import type { SourcesTab } from "@/components/dashboard/sources/sources-view";
import type { DateRangeKey } from "@/lib/date-range";
import { getDateRange } from "@/lib/date-range";
import { getDb } from "@/lib/db";
import { getEventProperties, getEventSeries, getEventsOverview } from "@/lib/queries/events";
import { getOverviewData } from "@/lib/queries/overview";
import { getRealtimeSnapshot } from "@/lib/queries/realtime";
import { getRevenueDashboardData, type RevenueTouch } from "@/lib/queries/revenue";
import { getLandingPages, getSourceReport } from "@/lib/queries/sources";
import { DEMO_SITE_ID } from "@/lib/site-access";
import type { UtmField } from "@/lib/sources";

type DemoSite = NonNullable<Awaited<ReturnType<typeof import("@/lib/site-access").getDemoSite>>>;

const PAGE_CACHE_SECONDS = 300;
const REALTIME_CACHE_SECONDS = 15;

export async function getCachedDemoOverview(site: DemoSite, rangeKey: DateRangeKey) {
  const db = await getDb();
  const load = unstable_cache(
    async (key: DateRangeKey) => {
      const range = getDateRange(key, site.timezone);
      return getOverviewData(db, DEMO_SITE_ID, range, site.timezone);
    },
    ["revtrail-demo-v1", "overview", DEMO_SITE_ID, site.timezone],
    { revalidate: PAGE_CACHE_SECONDS },
  );
  return load(rangeKey);
}

export async function getCachedDemoRealtime(site: DemoSite) {
  const db = await getDb();
  const load = unstable_cache(
    async () => getRealtimeSnapshot(db, DEMO_SITE_ID, site.createdAt, site.timezone),
    ["revtrail-demo-v1", "realtime", DEMO_SITE_ID, site.createdAt.toISOString(), site.timezone],
    { revalidate: REALTIME_CACHE_SECONDS },
  );
  return load();
}

export async function getCachedDemoSources(
  site: DemoSite,
  options: {
    rangeKey: DateRangeKey;
    tab: SourcesTab;
    utmField: UtmField;
    referrer: string | null;
    limit: 10 | 50;
  },
) {
  const db = await getDb();
  const load = unstable_cache(
    async (args: typeof options) => {
      const range = getDateRange(args.rangeKey, site.timezone);
      const [report, landingPages] = await Promise.all([
        getSourceReport(db, DEMO_SITE_ID, range, {
          kind: args.tab,
          utmField: args.utmField,
          limit: args.limit,
        }),
        args.tab === "referrers" && args.referrer
          ? getLandingPages(db, DEMO_SITE_ID, range, args.referrer, args.limit)
          : Promise.resolve({ items: [], hasMore: false }),
      ]);
      return { report, landingPages };
    },
    ["revtrail-demo-v1", "sources", DEMO_SITE_ID, site.timezone],
    { revalidate: PAGE_CACHE_SECONDS },
  );
  return load(options);
}

export async function getCachedDemoEvents(
  site: DemoSite,
  options: {
    rangeKey: DateRangeKey;
    eventName: string | null;
    limit: 10 | 50;
  },
) {
  const db = await getDb();
  const load = unstable_cache(
    async (args: typeof options) => {
      const range = getDateRange(args.rangeKey, site.timezone);
      const [overview, series, properties] = await Promise.all([
        getEventsOverview(db, DEMO_SITE_ID, range, args.limit),
        args.eventName
          ? getEventSeries(db, DEMO_SITE_ID, range, site.timezone, args.eventName)
          : Promise.resolve(null),
        args.eventName
          ? getEventProperties(db, DEMO_SITE_ID, range, args.eventName)
          : Promise.resolve([]),
      ]);
      return { overview, series, properties };
    },
    ["revtrail-demo-v1", "events", DEMO_SITE_ID, site.timezone],
    { revalidate: PAGE_CACHE_SECONDS },
  );
  return load(options);
}

export async function getCachedDemoRevenue(
  site: DemoSite,
  options: { rangeKey: DateRangeKey; touch: RevenueTouch },
) {
  const db = await getDb();
  const load = unstable_cache(
    async (args: typeof options) => {
      const range = getDateRange(args.rangeKey, site.timezone);
      return getRevenueDashboardData(db, DEMO_SITE_ID, range, site.timezone, args.touch);
    },
    ["revtrail-demo-v1", "revenue", DEMO_SITE_ID, site.timezone],
    { revalidate: PAGE_CACHE_SECONDS },
  );
  return load(options);
}
