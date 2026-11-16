import { unstable_cache } from "next/cache";
import type { SourcesTab } from "@/components/dashboard/sources/sources-view";
import type { DateRangeKey } from "@/lib/date-range";
import { getDateRange } from "@/lib/date-range";
import { getDb } from "@/lib/db";
import {
  getDemoOffsetMs,
  getDemoSeedTime,
  shiftDateForward,
  shiftIsoForward,
  shiftOrderedTimestampsForward,
} from "@/lib/demo-clock";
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

async function getOffset(db: Awaited<ReturnType<typeof getDb>>): Promise<number> {
  return getDemoOffsetMs(await getDemoSeedTime(db));
}

function getDemoRange(site: DemoSite, rangeKey: DateRangeKey, offsetMs: number) {
  return getDateRange(rangeKey, site.timezone, shiftDateForward(new Date(), -offsetMs));
}

export async function getCachedDemoOverview(site: DemoSite, rangeKey: DateRangeKey) {
  const db = await getDb();
  const offset = await getOffset(db);
  const load = unstable_cache(
    async (key: DateRangeKey) => {
      const range = getDemoRange(site, key, offset);
      const data = await getOverviewData(db, DEMO_SITE_ID, range, site.timezone);
      const paymentTimes = shiftOrderedTimestampsForward(
        data.recentPayments.map((payment) => payment.occurredAt),
        offset,
      );
      return {
        ...data,
        recentPayments: data.recentPayments.map((payment, index) => ({
          ...payment,
          occurredAt: paymentTimes[index] ?? shiftIsoForward(payment.occurredAt, offset),
        })),
        series: data.series.map((point) => ({
          ...point,
          timestamp: shiftIsoForward(point.timestamp, offset),
          label: formatShiftedBucket(point.timestamp, offset, site.timezone, rangeKey),
        })),
      };
    },
    ["revtrail-demo-v4", "overview", DEMO_SITE_ID, site.timezone, String(offset)],
    { revalidate: PAGE_CACHE_SECONDS },
  );
  return load(rangeKey);
}

export async function getCachedDemoRealtime(site: DemoSite) {
  const db = await getDb();
  const offset = await getOffset(db);
  const load = unstable_cache(
    async () => {
      const snapshot = await getRealtimeSnapshot(
        db,
        DEMO_SITE_ID,
        site.createdAt,
        site.timezone,
        shiftDateForward(new Date(), -offset),
      );
      const formatter = new Intl.DateTimeFormat("en", {
        timeZone: site.timezone,
        hour: "numeric",
        minute: "2-digit",
      });
      const eventTimes = shiftOrderedTimestampsForward(
        snapshot.events.map((event) => event.ts),
        offset,
      );
      return {
        ...snapshot,
        pageviewMinutes: snapshot.pageviewMinutes.map((point) => {
          const minuteMs = point.minuteMs + offset;
          return { ...point, minuteMs, label: formatter.format(minuteMs) };
        }),
        events: snapshot.events.map((event, index) => ({
          ...event,
          ts: eventTimes[index] ?? shiftIsoForward(event.ts, offset),
        })),
        lastEventAt: snapshot.lastEventAt ? shiftIsoForward(snapshot.lastEventAt, offset) : null,
        updatedAt: shiftIsoForward(snapshot.updatedAt, offset),
      };
    },
    [
      "revtrail-demo-v4",
      "realtime",
      DEMO_SITE_ID,
      site.createdAt.toISOString(),
      site.timezone,
      String(offset),
    ],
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
  const offset = await getOffset(db);
  const load = unstable_cache(
    async (args: typeof options) => {
      const range = getDemoRange(site, args.rangeKey, offset);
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
    ["revtrail-demo-v4", "sources", DEMO_SITE_ID, site.timezone, String(offset)],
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
  const offset = await getOffset(db);
  const load = unstable_cache(
    async (args: typeof options) => {
      const range = getDemoRange(site, args.rangeKey, offset);
      const [overview, series, properties] = await Promise.all([
        getEventsOverview(db, DEMO_SITE_ID, range, args.limit),
        args.eventName
          ? getEventSeries(db, DEMO_SITE_ID, range, site.timezone, args.eventName)
          : Promise.resolve(null),
        args.eventName
          ? getEventProperties(db, DEMO_SITE_ID, range, args.eventName)
          : Promise.resolve([]),
      ]);
      return {
        overview,
        series:
          series?.map((point) => ({
            ...point,
            timestamp: shiftIsoForward(point.timestamp, offset),
            label: formatShiftedBucket(point.timestamp, offset, site.timezone, args.rangeKey),
          })) ?? null,
        properties,
      };
    },
    ["revtrail-demo-v4", "events", DEMO_SITE_ID, site.timezone, String(offset)],
    { revalidate: PAGE_CACHE_SECONDS },
  );
  return load(options);
}

export async function getCachedDemoRevenue(
  site: DemoSite,
  options: { rangeKey: DateRangeKey; touch: RevenueTouch },
) {
  const db = await getDb();
  const offset = await getOffset(db);
  const load = unstable_cache(
    async (args: typeof options) => {
      const range = getDemoRange(site, args.rangeKey, offset);
      const data = await getRevenueDashboardData(
        db,
        DEMO_SITE_ID,
        range,
        site.timezone,
        args.touch,
      );
      const paymentTimes = shiftOrderedTimestampsForward(
        data.recentPayments.map((payment) => payment.occurredAt),
        offset,
      );
      return {
        ...data,
        series: data.series.map((point) => {
          const timestamp = shiftIsoForward(point.timestamp, offset);
          return {
            ...point,
            timestamp,
            day: formatDateKey(timestamp, site.timezone),
            label: formatShiftedBucket(point.timestamp, offset, site.timezone, args.rangeKey),
          };
        }),
        recentPayments: data.recentPayments.map((payment, index) => ({
          ...payment,
          occurredAt: new Date(
            paymentTimes[index] ?? shiftDateForward(payment.occurredAt, offset).toISOString(),
          ),
        })),
      };
    },
    ["revtrail-demo-v4", "revenue", DEMO_SITE_ID, site.timezone, String(offset)],
    { revalidate: PAGE_CACHE_SECONDS },
  );
  const data = await load(options);
  return data;
}

function formatShiftedBucket(
  timestamp: string,
  offsetMs: number,
  timezone: string,
  rangeKey: DateRangeKey,
): string {
  const shifted = shiftDateForward(new Date(timestamp), offsetMs);
  return rangeKey === "today" || rangeKey === "yesterday"
    ? `${new Intl.DateTimeFormat("en", {
        timeZone: timezone,
        hour: "2-digit",
        hourCycle: "h23",
      }).format(shifted)}:00`
    : new Intl.DateTimeFormat("en", { timeZone: timezone, month: "short", day: "2-digit" }).format(
        shifted,
      );
}

function formatDateKey(timestamp: string, timezone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(timestamp));
  const value = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${value.year}-${value.month}-${value.day}`;
}
