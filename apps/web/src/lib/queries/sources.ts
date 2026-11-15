import { sql } from "@revtrail/db";
import { sessions } from "@revtrail/db/schema";
import type { SQL, SQLWrapper } from "drizzle-orm";
import type { DateRange } from "@/lib/date-range";
import {
  buildAiAssistantHostConditionSql,
  buildChannelCaseSql,
  buildNormalizedHostSql,
  friendlySourceName,
  normalizeReferrerHost,
  percentChange,
  type UtmField,
} from "@/lib/sources";

type SourcesDatabase = {
  execute(query: SQL): PromiseLike<unknown>;
};

type SourceReportKind = "channels" | "referrers" | "ai_assistants" | "utm";

export type SourceReportOptions = {
  kind: SourceReportKind;
  utmField?: UtmField;
  limit?: 10 | 50;
};

export type SourceReportItem = {
  key: string;
  name: string;
  host: string | null;
  visitors: number;
  sessions: number;
  bounceRate: number | null;
  avgSessionDurationMs: number | null;
  visitorShare: number;
  visitorChange: number | null;
  revenue: number;
  payingCustomers: number;
};

export type SourceReport = {
  items: SourceReportItem[];
  revenueCurrency: string | null;
  totalVisitors: number;
  totalSessions: number;
  previousVisitors: number;
  hasMore: boolean;
};

export type LandingPageItem = {
  path: string;
  visitors: number;
  sessions: number;
};

type AggregateRecord = {
  dimension: string | null;
  is_total: number | string;
  current_visitors: number | string;
  previous_visitors: number | string;
  current_sessions: number | string;
  previous_sessions: number | string;
  current_bounced_sessions: number | string;
  current_avg_duration_ms: number | string | null;
  current_revenue: number | string;
  current_paying_customers: number | string;
  revenue_currency: string | null;
};

type LandingPageRecord = {
  path: string;
  visitors: number | string;
  sessions: number | string;
};

const SOURCE_LABELS: Record<string, string> = {
  "AI assistants": "AI assistants",
  Direct: "Direct",
  Other: "Other tagged traffic",
  Email: "Email",
  Paid: "Paid",
  Referral: "Referral",
  Search: "Search",
  Social: "Social",
};

export async function getSourceReport(
  db: SourcesDatabase,
  siteId: string,
  range: DateRange,
  options: SourceReportOptions,
): Promise<SourceReport> {
  const from = range.from.toISOString();
  const to = range.to.toISOString();
  const prevFrom = range.prevFrom.toISOString();
  const prevTo = range.prevTo.toISOString();
  const limit = options.limit === 50 ? 50 : 10;
  const dimension = sourceDimension(options);
  const query = sql`
    WITH scoped_sessions AS (
      SELECT
        ${dimension} AS dimension,
        CASE WHEN started_at >= ${from} THEN 'current' ELSE 'previous' END AS period,
        visitor_id,
        pageviews,
        started_at,
        last_seen
      FROM ${sessions}
      WHERE site_id = ${siteId}
        AND (
          (started_at >= ${from} AND started_at < ${to})
          OR (started_at >= ${prevFrom} AND started_at < ${prevTo})
        )
    ), aggregates AS (
      SELECT
        dimension,
        GROUPING(dimension)::int AS is_total,
        COUNT(DISTINCT visitor_id) FILTER (WHERE period = 'current')::int AS current_visitors,
        COUNT(DISTINCT visitor_id) FILTER (WHERE period = 'previous')::int AS previous_visitors,
        COUNT(*) FILTER (WHERE period = 'current')::int AS current_sessions,
        COUNT(*) FILTER (WHERE period = 'previous')::int AS previous_sessions,
        COUNT(*) FILTER (WHERE period = 'current' AND pageviews <= 1)::int AS current_bounced_sessions,
        AVG(EXTRACT(EPOCH FROM (last_seen - started_at)) * 1000)
          FILTER (WHERE period = 'current' AND pageviews > 1)::float8 AS current_avg_duration_ms
      FROM scoped_sessions
      GROUP BY GROUPING SETS ((dimension), ())
      HAVING GROUPING(dimension) = 1 OR dimension IS NOT NULL
    ), selected_currency AS (
      SELECT currency
      FROM events
      WHERE site_id = ${siteId}
        AND type = 'revenue'
        AND currency IS NOT NULL
        AND ts >= ${from}
        AND ts < ${to}
      GROUP BY currency
      ORDER BY COUNT(*) DESC, currency ASC
      LIMIT 1
    ), raw_visitor_source_revenue AS (
      SELECT
        ${dimension} AS dimension,
        event.visitor_id,
        event.revenue_amount
      FROM events AS event
      LEFT JOIN ${sessions}
        ON ${sessions.siteId} = event.site_id
        AND ${sessions.sessionId} = event.session_id
      WHERE event.site_id = ${siteId}
        AND event.type = 'revenue'
        AND event.revenue_amount IS NOT NULL
        AND event.currency = (SELECT currency FROM selected_currency)
        AND event.ts >= ${from}
        AND event.ts < ${to}
    ), visitor_source_revenue AS (
      SELECT dimension, visitor_id, SUM(revenue_amount)::bigint AS net
      FROM raw_visitor_source_revenue
      WHERE dimension IS NOT NULL
      GROUP BY dimension, visitor_id
    ), revenue_aggregates AS (
      SELECT
        dimension,
        SUM(net)::bigint AS current_revenue,
        COUNT(*) FILTER (WHERE net > 0 AND visitor_id <> 'unattributed')::int AS current_paying_customers
      FROM visitor_source_revenue
      GROUP BY dimension
    )
    SELECT
      aggregates.*,
      COALESCE(revenue_aggregates.current_revenue, 0)::bigint AS current_revenue,
      COALESCE(revenue_aggregates.current_paying_customers, 0)::int AS current_paying_customers,
      (SELECT currency FROM selected_currency) AS revenue_currency
    FROM aggregates
    LEFT JOIN revenue_aggregates ON revenue_aggregates.dimension = aggregates.dimension
    ORDER BY aggregates.is_total DESC, aggregates.current_visitors DESC, aggregates.current_sessions DESC, aggregates.dimension ASC
    LIMIT ${limit + 2}
  `;

  const records = (await db.execute(query)) as unknown as AggregateRecord[];
  const total = records.find((record) => Number(record.is_total) === 1);
  const totalVisitors = Number(total?.current_visitors ?? 0);
  const totalSessions = Number(total?.current_sessions ?? 0);
  const previousVisitors = Number(total?.previous_visitors ?? 0);
  const revenueCurrency = total?.revenue_currency?.trim() ?? null;
  const dimensionRecords = records.filter((record) => Number(record.is_total) !== 1);
  const hasMore = dimensionRecords.length > limit;

  const items = dimensionRecords.slice(0, limit).flatMap((record) => {
    if (record.dimension === null) return [];
    const visitors = Number(record.current_visitors);
    const sessions = Number(record.current_sessions);
    const bounceCount = Number(record.current_bounced_sessions);
    const previousSourceVisitors = Number(record.previous_visitors);

    return [
      {
        key: record.dimension,
        name: sourceName(record.dimension, options),
        host:
          options.kind === "referrers" || options.kind === "ai_assistants"
            ? record.dimension === "Direct"
              ? null
              : record.dimension
            : options.kind === "utm" &&
                (options.utmField ?? "source") === "source" &&
                isHostValue(record.dimension)
              ? normalizeReferrerHost(record.dimension)
              : null,
        visitors,
        sessions,
        bounceRate: sessions > 0 ? bounceCount / sessions : null,
        avgSessionDurationMs:
          record.current_avg_duration_ms === null ? null : Number(record.current_avg_duration_ms),
        visitorShare: totalVisitors > 0 ? visitors / totalVisitors : 0,
        visitorChange: percentChange(visitors, previousSourceVisitors),
        revenue: Number(record.current_revenue),
        payingCustomers: Number(record.current_paying_customers),
      },
    ];
  });

  return { items, revenueCurrency, totalVisitors, totalSessions, previousVisitors, hasMore };
}

export async function getLandingPages(
  db: SourcesDatabase,
  siteId: string,
  range: DateRange,
  referrer: string,
  limit: 10 | 50 = 10,
): Promise<{ items: LandingPageItem[]; hasMore: boolean }> {
  const from = range.from.toISOString();
  const to = range.to.toISOString();
  const normalized = normalizeReferrerHost(referrer);
  const isDirect = referrer.toLowerCase() === "direct";
  const referrerFilter = isDirect
    ? sql`${sql.raw(buildNormalizedHostSql())} = ''`
    : sql`${sql.raw(buildNormalizedHostSql())} = ${normalized ?? ""}`;
  const rowLimit = limit === 50 ? 50 : 10;
  const query = sql`
    SELECT
      entry_path AS path,
      COUNT(DISTINCT visitor_id)::int AS visitors,
      COUNT(*)::int AS sessions
    FROM ${sessions}
    WHERE site_id = ${siteId}
      AND started_at >= ${from}
      AND started_at < ${to}
      AND ${referrerFilter}
    GROUP BY entry_path
    ORDER BY sessions DESC, visitors DESC, path ASC
    LIMIT ${rowLimit + 1}
  `;

  const records = (await db.execute(query)) as unknown as LandingPageRecord[];
  return {
    items: records.slice(0, rowLimit).map((record) => ({
      path: record.path,
      visitors: Number(record.visitors),
      sessions: Number(record.sessions),
    })),
    hasMore: records.length > rowLimit,
  };
}

function sourceDimension(options: SourceReportOptions): SQL {
  switch (options.kind) {
    case "channels":
      return sql.raw(buildChannelCaseSql());
    case "referrers":
      return sql`COALESCE(NULLIF(${sql.raw(buildNormalizedHostSql())}, ''), 'Direct')`;
    case "ai_assistants":
      return sql`CASE WHEN ${sql.raw(buildAiAssistantHostConditionSql())} THEN NULLIF(${sql.raw(buildNormalizedHostSql())}, '') END`;
    case "utm": {
      const field = options.utmField ?? "source";
      const columns: Record<UtmField, SQLWrapper> = {
        source: sessions.utmSource,
        medium: sessions.utmMedium,
        campaign: sessions.utmCampaign,
        term: sessions.utmTerm,
        content: sessions.utmContent,
      };
      return sql`COALESCE(NULLIF(BTRIM(${columns[field]}), ''), '(not set)')`;
    }
  }
}

function sourceName(value: string, options: SourceReportOptions): string {
  if (options.kind === "channels") return SOURCE_LABELS[value] ?? value;
  if (options.kind === "referrers" || options.kind === "ai_assistants")
    return value === "Direct" ? "Direct" : friendlySourceName(value);
  if (options.kind === "utm" && (options.utmField ?? "source") === "source" && isHostValue(value))
    return friendlySourceName(value);
  return value === "(not set)" ? "Not set" : value;
}

function isHostValue(value: string): boolean {
  return /^[a-z\d-]+(?:\.[a-z\d-]+)+$/i.test(value);
}
