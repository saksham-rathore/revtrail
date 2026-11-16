import { sql } from "@revtrail/db";
import { events, sessions } from "@revtrail/db/schema";
import type { SQL } from "drizzle-orm";
import type { DateRange } from "@/lib/date-range";
import {
  buildAiAssistantHostConditionSql,
  buildChannelCaseSql,
  buildNormalizedHostSql,
  friendlySourceName,
} from "@/lib/sources";

export type OverviewMetric =
  | "visitors"
  | "pageviews"
  | "bounceRate"
  | "avgDuration"
  | "revenue"
  | "revenuePerVisitor";
export type OverviewSessionPanel =
  | "entryPages"
  | "exitPages"
  | "channels"
  | "referrers"
  | "campaigns"
  | "aiAssistants"
  | "countries"
  | "regions"
  | "cities"
  | "devices"
  | "browsers"
  | "operatingSystems";

export type OverviewKpi = { current: number; previous: number };
export type OverviewKpis = {
  visitors: OverviewKpi;
  pageviews: OverviewKpi;
  sessions: OverviewKpi;
  bounceRate: { current: number | null; previous: number | null };
  avgDuration: { current: number | null; previous: number | null };
  revenue: OverviewKpi;
  revenuePerVisitor: { current: number | null; previous: number | null };
  revenueCurrency: string | null;
};

export type OverviewSeriesPoint = {
  timestamp: string;
  label: string;
  visitors: number;
  previousVisitors: number;
  pageviews: number;
  previousPageviews: number;
  sessions: number;
  previousSessions: number;
  bounceRate: number;
  previousBounceRate: number;
  avgDuration: number;
  previousAvgDuration: number;
  revenue: number;
  previousRevenue: number;
  payments: number;
  previousPayments: number;
  topSource: string | null;
};

export type OverviewPanelItem = {
  key: string;
  label: string;
  count: number;
  share: number;
  visitors: number;
  revenue: number;
  paymentCount: number;
};

export type OverviewEventItem = OverviewPanelItem & {
  conversionRate: number;
};

export type OverviewPanels = Record<OverviewSessionPanel, OverviewPanelItem[]> & {
  pages: OverviewPanelItem[];
};

export type OverviewPayment = {
  id: string;
  amount: number;
  currency: string;
  occurredAt: string;
  source: string;
  host: string | null;
  country: string | null;
};

export type OverviewData = {
  kpis: OverviewKpis;
  series: OverviewSeriesPoint[];
  panels: OverviewPanels;
  events: OverviewEventItem[];
  recentPayments: OverviewPayment[];
  hasData: boolean;
};

export type OverviewDatabase = {
  execute(query: SQL): PromiseLike<unknown>;
};

type RawKpis = {
  current_visitors: number | string;
  previous_visitors: number | string;
  current_sessions: number | string;
  previous_sessions: number | string;
  current_bounces: number | string;
  previous_bounces: number | string;
  current_avg_duration: number | string | null;
  previous_avg_duration: number | string | null;
  current_pageviews: number | string;
  previous_pageviews: number | string;
  current_revenue: number | string;
  previous_revenue: number | string;
  revenue_currency: string | null;
};

type RawSeries = {
  timestamp_ms: number | string;
  label: string;
  current_visitors: number | string;
  previous_visitors: number | string;
  current_pageviews: number | string;
  previous_pageviews: number | string;
  current_sessions: number | string;
  previous_sessions: number | string;
  current_bounces: number | string;
  previous_bounces: number | string;
  current_avg_duration: number | string | null;
  previous_avg_duration: number | string | null;
  current_revenue: number | string;
  previous_revenue: number | string;
  current_payments: number | string;
  previous_payments: number | string;
  top_source: string | null;
};

type RawPanel = {
  category: string;
  dimension: string;
  item_count: number | string;
  visitors: number | string;
  total_count: number | string;
};

type RawSourceRevenue = {
  category: string;
  dimension: string;
  revenue: number | string;
  payment_count: number | string;
};

const SESSION_PANEL_KEYS: OverviewSessionPanel[] = [
  "entryPages",
  "exitPages",
  "channels",
  "referrers",
  "campaigns",
  "aiAssistants",
  "countries",
  "regions",
  "cities",
  "devices",
  "browsers",
  "operatingSystems",
];

const SESSION_CATEGORY_KEYS: Record<string, OverviewSessionPanel> = {
  entry_pages: "entryPages",
  exit_pages: "exitPages",
  channels: "channels",
  referrers: "referrers",
  campaigns: "campaigns",
  ai_assistants: "aiAssistants",
  countries: "countries",
  regions: "regions",
  cities: "cities",
  devices: "devices",
  browsers: "browsers",
  operating_systems: "operatingSystems",
};

const QUERY_COUNT = 6;

export async function getOverviewData(
  db: OverviewDatabase,
  siteId: string,
  range: DateRange,
  timezone: string,
): Promise<OverviewData> {
  const [kpis, series, sessionRows, eventRows, sourceRevenueRows, recentPayments] =
    await Promise.all([
      getOverviewKpis(db, siteId, range),
      getOverviewSeries(db, siteId, range, timezone),
      getOverviewSessionPanels(db, siteId, range),
      getOverviewEventPanels(db, siteId, range),
      getOverviewSourceRevenue(db, siteId, range),
      getRecentPayments(db, siteId, range),
    ]);

  const panels = createEmptyPanels();
  const eventItems: OverviewEventItem[] = [];
  const sourceRevenue = new Map(
    sourceRevenueRows.map((row) => [
      `${row.category}:${row.dimension}`,
      { revenue: Number(row.revenue), paymentCount: Number(row.payment_count) },
    ]),
  );
  for (const row of sessionRows) {
    const category = SESSION_CATEGORY_KEYS[row.category];
    if (!category) continue;
    const count = Number(row.item_count);
    const visitors = Number(row.visitors);
    const total = Number(row.total_count);
    const rawLabel = row.dimension;
    const attributedRevenue = sourceRevenue.get(`${row.category}:${rawLabel}`);
    const label =
      category === "referrers"
        ? rawLabel === "Direct"
          ? "Direct"
          : friendlySourceName(rawLabel)
        : rawLabel;

    panels[category].push({
      key: rawLabel,
      label,
      count,
      share: total > 0 ? count / total : 0,
      visitors,
      revenue: attributedRevenue?.revenue ?? 0,
      paymentCount: attributedRevenue?.paymentCount ?? 0,
    });
  }

  for (const row of eventRows) {
    const count = Number(row.item_count);
    const visitors = Number(row.visitors);
    const total = Number(row.total_count);
    const item: OverviewPanelItem = {
      key: row.dimension,
      label: row.dimension,
      count,
      share: total > 0 ? count / total : 0,
      visitors,
      revenue: 0,
      paymentCount: 0,
    };

    if (row.category === "pages") panels.pages.push(item);
    if (row.category === "custom_events") {
      eventItems.push({
        ...item,
        conversionRate: kpis.visitors.current > 0 ? (visitors / kpis.visitors.current) * 100 : 0,
      });
    }
  }

  const hasData =
    kpis.sessions.current > 0 ||
    kpis.pageviews.current > 0 ||
    kpis.revenue.current !== 0 ||
    eventItems.length > 0;

  return {
    kpis,
    series,
    panels,
    events: eventItems,
    recentPayments,
    hasData,
  };
}

export const OVERVIEW_QUERY_COUNT = QUERY_COUNT;

export async function getOverviewKpis(
  db: OverviewDatabase,
  siteId: string,
  range: DateRange,
): Promise<OverviewKpis> {
  const from = range.from.toISOString();
  const to = range.to.toISOString();
  const prevFrom = range.prevFrom.toISOString();
  const prevTo = range.prevTo.toISOString();
  const records = (await db.execute(sql`
    WITH session_totals AS (
      SELECT
        COUNT(DISTINCT visitor_id) FILTER (
          WHERE started_at >= ${from} AND started_at < ${to}
        )::int AS current_visitors,
        COUNT(DISTINCT visitor_id) FILTER (
          WHERE started_at >= ${prevFrom} AND started_at < ${prevTo}
        )::int AS previous_visitors,
        COUNT(*) FILTER (
          WHERE started_at >= ${from} AND started_at < ${to}
        )::int AS current_sessions,
        COUNT(*) FILTER (
          WHERE started_at >= ${prevFrom} AND started_at < ${prevTo}
        )::int AS previous_sessions,
        COUNT(*) FILTER (
          WHERE started_at >= ${from} AND started_at < ${to} AND pageviews <= 1
        )::int AS current_bounces,
        COUNT(*) FILTER (
          WHERE started_at >= ${prevFrom} AND started_at < ${prevTo} AND pageviews <= 1
        )::int AS previous_bounces,
        AVG(EXTRACT(EPOCH FROM (last_seen - started_at)) * 1000) FILTER (
          WHERE started_at >= ${from} AND started_at < ${to} AND pageviews > 1
        )::float8 AS current_avg_duration,
        AVG(EXTRACT(EPOCH FROM (last_seen - started_at)) * 1000) FILTER (
          WHERE started_at >= ${prevFrom} AND started_at < ${prevTo} AND pageviews > 1
        )::float8 AS previous_avg_duration
      FROM ${sessions}
      WHERE site_id = ${siteId}
        AND started_at >= ${prevFrom}
        AND started_at < ${to}
    ),
    pageview_totals AS (
      SELECT
        COUNT(*) FILTER (WHERE ts >= ${from} AND ts < ${to})::int AS current_pageviews,
        COUNT(*) FILTER (WHERE ts >= ${prevFrom} AND ts < ${prevTo})::int AS previous_pageviews
      FROM ${events}
      WHERE site_id = ${siteId}
        AND type = 'pageview'
        AND ts >= ${prevFrom}
        AND ts < ${to}
    ),
    selected_currency AS (
      SELECT currency
      FROM ${events}
      WHERE site_id = ${siteId}
        AND type = 'revenue'
        AND currency IS NOT NULL
        AND ts >= ${prevFrom}
        AND ts < ${to}
      GROUP BY currency
      ORDER BY COUNT(*) DESC, currency ASC
      LIMIT 1
    ),
    revenue_totals AS (
      SELECT
        COALESCE(SUM(revenue_amount) FILTER (WHERE ts >= ${from} AND ts < ${to}), 0)::bigint AS current_revenue,
        COALESCE(SUM(revenue_amount) FILTER (WHERE ts >= ${prevFrom} AND ts < ${prevTo}), 0)::bigint AS previous_revenue
      FROM ${events}
      WHERE site_id = ${siteId}
        AND type = 'revenue'
        AND ts >= ${prevFrom}
        AND ts < ${to}
        AND currency = (SELECT currency FROM selected_currency)
    )
    SELECT
      session_totals.*,
      pageview_totals.*,
      revenue_totals.*,
      (SELECT currency FROM selected_currency) AS revenue_currency
    FROM session_totals
    CROSS JOIN pageview_totals
    CROSS JOIN revenue_totals
  `)) as unknown as RawKpis[];
  const row = records[0];

  const currentSessions = Number(row?.current_sessions ?? 0);
  const previousSessions = Number(row?.previous_sessions ?? 0);
  const currentBounces = Number(row?.current_bounces ?? 0);
  const previousBounces = Number(row?.previous_bounces ?? 0);
  const currentVisitors = Number(row?.current_visitors ?? 0);
  const previousVisitors = Number(row?.previous_visitors ?? 0);
  const currentRevenue = Number(row?.current_revenue ?? 0);
  const previousRevenue = Number(row?.previous_revenue ?? 0);

  return {
    visitors: {
      current: currentVisitors,
      previous: previousVisitors,
    },
    pageviews: {
      current: Number(row?.current_pageviews ?? 0),
      previous: Number(row?.previous_pageviews ?? 0),
    },
    sessions: {
      current: currentSessions,
      previous: previousSessions,
    },
    bounceRate: {
      current: currentSessions > 0 ? currentBounces / currentSessions : null,
      previous: previousSessions > 0 ? previousBounces / previousSessions : null,
    },
    avgDuration: {
      current: row?.current_avg_duration == null ? null : Number(row.current_avg_duration),
      previous: row?.previous_avg_duration == null ? null : Number(row.previous_avg_duration),
    },
    revenue: {
      current: currentRevenue,
      previous: previousRevenue,
    },
    revenuePerVisitor: {
      current: currentVisitors > 0 ? currentRevenue / currentVisitors : null,
      previous: previousVisitors > 0 ? previousRevenue / previousVisitors : null,
    },
    revenueCurrency: row?.revenue_currency?.trim() ?? null,
  };
}

export async function getOverviewSeries(
  db: OverviewDatabase,
  siteId: string,
  range: DateRange,
  timezone: string,
): Promise<OverviewSeriesPoint[]> {
  const from = range.from.toISOString();
  const to = range.to.toISOString();
  const prevFrom = range.prevFrom.toISOString();
  const prevTo = range.prevTo.toISOString();
  const unit = range.bucket;
  const step = unit === "hour" ? "interval '1 hour'" : "interval '1 day'";
  const stepSeconds = unit === "hour" ? 3600 : 86400;
  const labelFormat = unit === "hour" ? "HH24:00" : "Mon DD";

  const rows = (await db.execute(sql`
    WITH chart_buckets AS (
      SELECT
        bucket,
        (ROW_NUMBER() OVER (ORDER BY bucket) - 1)::int AS bucket_index,
        to_char(bucket, ${labelFormat}) AS label
      FROM generate_series(
        date_trunc(${unit}, ${from}::timestamptz AT TIME ZONE ${timezone}),
        date_trunc(${unit}, (${to}::timestamptz - interval '1 millisecond') AT TIME ZONE ${timezone}),
        ${sql.raw(step)}
      ) AS bucket
    ),
    scoped_sessions AS (
      SELECT
        started_at,
        last_seen,
        pageviews,
        visitor_id,
        CASE WHEN started_at >= ${from} THEN 'current' ELSE 'previous' END AS period,
        CASE
          WHEN started_at >= ${from} THEN ${from}::timestamptz
          ELSE ${prevFrom}::timestamptz
        END AS period_start
      FROM ${sessions}
      WHERE site_id = ${siteId}
        AND (
          (started_at >= ${from} AND started_at < ${to})
          OR (started_at >= ${prevFrom} AND started_at < ${prevTo})
        )
    ),
    bucketed_sessions AS (
      SELECT
        period,
        FLOOR(EXTRACT(EPOCH FROM (
          date_trunc(${unit}, started_at AT TIME ZONE ${timezone})
          - date_trunc(${unit}, period_start AT TIME ZONE ${timezone})
        )) / ${stepSeconds})::int AS bucket_index,
        visitor_id,
        pageviews,
        last_seen,
        started_at
      FROM scoped_sessions
    ),
    session_metrics AS (
      SELECT
        period,
        bucket_index,
        COUNT(DISTINCT visitor_id)::int AS visitors,
        COUNT(*)::int AS sessions,
        COUNT(*) FILTER (WHERE pageviews <= 1)::int AS bounces,
        AVG(EXTRACT(EPOCH FROM (last_seen - started_at)) * 1000)
          FILTER (WHERE pageviews > 1)::float8 AS avg_duration
      FROM bucketed_sessions
      GROUP BY period, bucket_index
    ),
    scoped_pageviews AS (
      SELECT
        ts,
        CASE WHEN ts >= ${from} THEN 'current' ELSE 'previous' END AS period,
        CASE
          WHEN ts >= ${from} THEN ${from}::timestamptz
          ELSE ${prevFrom}::timestamptz
        END AS period_start
      FROM ${events}
      WHERE site_id = ${siteId}
        AND type = 'pageview'
        AND (
          (ts >= ${from} AND ts < ${to})
          OR (ts >= ${prevFrom} AND ts < ${prevTo})
        )
    ),
    bucketed_pageviews AS (
      SELECT
        period,
        FLOOR(EXTRACT(EPOCH FROM (
          date_trunc(${unit}, ts AT TIME ZONE ${timezone})
          - date_trunc(${unit}, period_start AT TIME ZONE ${timezone})
        )) / ${stepSeconds})::int AS bucket_index
      FROM scoped_pageviews
    ),
    pageview_metrics AS (
      SELECT period, bucket_index, COUNT(*)::int AS pageviews
      FROM bucketed_pageviews
      GROUP BY period, bucket_index
    ),
    scoped_revenue AS (
      SELECT
        event.ts,
        event.revenue_amount,
        event.currency,
        session.referrer_host,
        session.utm_source,
        CASE WHEN event.ts >= ${from} THEN 'current' ELSE 'previous' END AS period,
        CASE
          WHEN event.ts >= ${from} THEN ${from}::timestamptz
          ELSE ${prevFrom}::timestamptz
        END AS period_start
      FROM ${events} AS event
      LEFT JOIN ${sessions} AS session
        ON session.site_id = event.site_id
        AND session.session_id = event.session_id
      WHERE event.site_id = ${siteId}
        AND event.type = 'revenue'
        AND (
          (event.ts >= ${from} AND event.ts < ${to})
          OR (event.ts >= ${prevFrom} AND event.ts < ${prevTo})
        )
    ),
    selected_currency AS (
      SELECT currency
      FROM scoped_revenue
      WHERE currency IS NOT NULL
      GROUP BY currency
      ORDER BY COUNT(*) DESC, currency ASC
      LIMIT 1
    ),
    bucketed_revenue AS (
      SELECT
        period,
        FLOOR(EXTRACT(EPOCH FROM (
          date_trunc(${unit}, ts AT TIME ZONE ${timezone})
          - date_trunc(${unit}, period_start AT TIME ZONE ${timezone})
        )) / ${stepSeconds})::int AS bucket_index,
        revenue_amount,
        COALESCE(
          NULLIF(${sql.raw(buildNormalizedHostSql("referrer_host"))}, ''),
          NULLIF(BTRIM(COALESCE(utm_source, '')), ''),
          'Direct'
        ) AS source
      FROM scoped_revenue
      WHERE currency = (SELECT currency FROM selected_currency)
    ),
    revenue_metrics AS (
      SELECT
        period,
        bucket_index,
        COALESCE(SUM(revenue_amount), 0)::bigint AS revenue,
        COUNT(*) FILTER (WHERE revenue_amount > 0)::int AS payments
      FROM bucketed_revenue
      GROUP BY period, bucket_index
    ),
    ranked_top_sources AS (
      SELECT
        period,
        bucket_index,
        source,
        ROW_NUMBER() OVER (
          PARTITION BY period, bucket_index
          ORDER BY SUM(revenue_amount) DESC, source ASC
        )::int AS rank
      FROM bucketed_revenue
      GROUP BY period, bucket_index, source
    ),
    top_sources AS (
      SELECT period, bucket_index, source
      FROM ranked_top_sources
      WHERE rank = 1
    )
    SELECT
      chart_buckets.label,
      (EXTRACT(EPOCH FROM (chart_buckets.bucket AT TIME ZONE ${timezone})) * 1000)::bigint AS timestamp_ms,
      COALESCE(MAX(session_metrics.visitors) FILTER (WHERE session_metrics.period = 'current'), 0)::int AS current_visitors,
      COALESCE(MAX(session_metrics.visitors) FILTER (WHERE session_metrics.period = 'previous'), 0)::int AS previous_visitors,
      COALESCE(MAX(pageview_metrics.pageviews) FILTER (WHERE pageview_metrics.period = 'current'), 0)::int AS current_pageviews,
      COALESCE(MAX(pageview_metrics.pageviews) FILTER (WHERE pageview_metrics.period = 'previous'), 0)::int AS previous_pageviews,
      COALESCE(MAX(session_metrics.sessions) FILTER (WHERE session_metrics.period = 'current'), 0)::int AS current_sessions,
      COALESCE(MAX(session_metrics.sessions) FILTER (WHERE session_metrics.period = 'previous'), 0)::int AS previous_sessions,
      COALESCE(MAX(session_metrics.bounces) FILTER (WHERE session_metrics.period = 'current'), 0)::int AS current_bounces,
      COALESCE(MAX(session_metrics.bounces) FILTER (WHERE session_metrics.period = 'previous'), 0)::int AS previous_bounces,
      MAX(session_metrics.avg_duration) FILTER (WHERE session_metrics.period = 'current') AS current_avg_duration,
      MAX(session_metrics.avg_duration) FILTER (WHERE session_metrics.period = 'previous') AS previous_avg_duration,
      COALESCE(MAX(revenue_metrics.revenue) FILTER (WHERE revenue_metrics.period = 'current'), 0)::bigint AS current_revenue,
      COALESCE(MAX(revenue_metrics.revenue) FILTER (WHERE revenue_metrics.period = 'previous'), 0)::bigint AS previous_revenue,
      COALESCE(MAX(revenue_metrics.payments) FILTER (WHERE revenue_metrics.period = 'current'), 0)::int AS current_payments,
      COALESCE(MAX(revenue_metrics.payments) FILTER (WHERE revenue_metrics.period = 'previous'), 0)::int AS previous_payments,
      MAX(top_sources.source) FILTER (WHERE top_sources.period = 'current') AS top_source
    FROM chart_buckets
    LEFT JOIN session_metrics ON session_metrics.bucket_index = chart_buckets.bucket_index
    LEFT JOIN pageview_metrics ON pageview_metrics.bucket_index = chart_buckets.bucket_index
    LEFT JOIN revenue_metrics ON revenue_metrics.bucket_index = chart_buckets.bucket_index
    LEFT JOIN top_sources ON top_sources.bucket_index = chart_buckets.bucket_index
    GROUP BY chart_buckets.bucket_index, chart_buckets.bucket, chart_buckets.label
    ORDER BY chart_buckets.bucket_index
  `)) as unknown as RawSeries[];

  return rows.map((row) => {
    const currentSessions = Number(row.current_sessions);
    const previousSessions = Number(row.previous_sessions);
    const currentBounces = Number(row.current_bounces);
    const previousBounces = Number(row.previous_bounces);

    return {
      timestamp: new Date(Number(row.timestamp_ms)).toISOString(),
      label: row.label,
      visitors: Number(row.current_visitors),
      previousVisitors: Number(row.previous_visitors),
      pageviews: Number(row.current_pageviews),
      previousPageviews: Number(row.previous_pageviews),
      sessions: currentSessions,
      previousSessions,
      bounceRate: currentSessions > 0 ? currentBounces / currentSessions : 0,
      previousBounceRate: previousSessions > 0 ? previousBounces / previousSessions : 0,
      avgDuration: row.current_avg_duration == null ? 0 : Number(row.current_avg_duration),
      previousAvgDuration:
        row.previous_avg_duration == null ? 0 : Number(row.previous_avg_duration),
      revenue: Number(row.current_revenue),
      previousRevenue: Number(row.previous_revenue),
      payments: Number(row.current_payments),
      previousPayments: Number(row.previous_payments),
      topSource: row.top_source ? friendlySourceName(row.top_source) : null,
    };
  });
}

async function getOverviewSessionPanels(
  db: OverviewDatabase,
  siteId: string,
  range: DateRange,
): Promise<RawPanel[]> {
  const from = range.from.toISOString();
  const to = range.to.toISOString();
  return db.execute(sql`
    WITH scoped_sessions AS (
      SELECT
        visitor_id,
        entry_path,
        exit_path,
        referrer_host,
        utm_source,
        utm_medium,
        utm_campaign,
        utm_term,
        utm_content,
        click_id,
        country,
        region,
        city,
        device,
        browser,
        os
      FROM ${sessions}
      WHERE site_id = ${siteId}
        AND started_at >= ${from}
        AND started_at < ${to}
    ),
    dimensions AS (
      SELECT 'entry_pages'::text AS category, entry_path AS dimension, COUNT(*)::int AS item_count, COUNT(DISTINCT visitor_id)::int AS visitors
      FROM scoped_sessions
      GROUP BY entry_path

      UNION ALL
      SELECT 'exit_pages', exit_path, COUNT(*)::int, COUNT(DISTINCT visitor_id)::int
      FROM scoped_sessions
      WHERE exit_path IS NOT NULL AND BTRIM(exit_path) <> ''
      GROUP BY exit_path

      UNION ALL
      SELECT 'channels', ${sql.raw(buildChannelCaseSql())}, COUNT(*)::int, COUNT(DISTINCT visitor_id)::int
      FROM scoped_sessions
      GROUP BY 2

      UNION ALL
      SELECT 'referrers', COALESCE(NULLIF(${sql.raw(buildNormalizedHostSql())}, ''), 'Direct'), COUNT(*)::int, COUNT(DISTINCT visitor_id)::int
      FROM scoped_sessions
      GROUP BY 2

      UNION ALL
      SELECT 'campaigns', COALESCE(NULLIF(BTRIM(utm_campaign), ''), 'Not set'), COUNT(*)::int, COUNT(DISTINCT visitor_id)::int
      FROM scoped_sessions
      GROUP BY 2

      UNION ALL
      SELECT 'ai_assistants', COALESCE(NULLIF(${sql.raw(buildNormalizedHostSql())}, ''), 'Unknown'), COUNT(*)::int, COUNT(DISTINCT visitor_id)::int
      FROM scoped_sessions
      WHERE ${sql.raw(buildAiAssistantHostConditionSql())}
      GROUP BY 2

      UNION ALL
      SELECT 'countries', COALESCE(NULLIF(BTRIM(country), ''), 'ZZ'), COUNT(*)::int, COUNT(DISTINCT visitor_id)::int
      FROM scoped_sessions
      GROUP BY 2

      UNION ALL
      SELECT 'regions', COALESCE(NULLIF(BTRIM(region), ''), 'Unknown'), COUNT(*)::int, COUNT(DISTINCT visitor_id)::int
      FROM scoped_sessions
      GROUP BY 2

      UNION ALL
      SELECT 'cities', COALESCE(NULLIF(BTRIM(city), ''), 'Unknown'), COUNT(*)::int, COUNT(DISTINCT visitor_id)::int
      FROM scoped_sessions
      GROUP BY 2

      UNION ALL
      SELECT 'devices', COALESCE(NULLIF(BTRIM(device), ''), 'Unknown'), COUNT(*)::int, COUNT(DISTINCT visitor_id)::int
      FROM scoped_sessions
      GROUP BY 2

      UNION ALL
      SELECT 'browsers', COALESCE(NULLIF(BTRIM(browser), ''), 'Unknown'), COUNT(*)::int, COUNT(DISTINCT visitor_id)::int
      FROM scoped_sessions
      GROUP BY 2

      UNION ALL
      SELECT 'operating_systems', COALESCE(NULLIF(BTRIM(os), ''), 'Unknown'), COUNT(*)::int, COUNT(DISTINCT visitor_id)::int
      FROM scoped_sessions
      GROUP BY 2
    ),
    ranked AS (
      SELECT
        category,
        dimension,
        item_count,
        visitors,
        SUM(item_count) OVER (PARTITION BY category)::int AS total_count,
        ROW_NUMBER() OVER (PARTITION BY category ORDER BY item_count DESC, dimension ASC)::int AS rank
      FROM dimensions
    )
    SELECT category, dimension, item_count, visitors, total_count
    FROM ranked
    WHERE rank <= 10
    ORDER BY category, rank
  `) as PromiseLike<RawPanel[]>;
}

async function getOverviewSourceRevenue(
  db: OverviewDatabase,
  siteId: string,
  range: DateRange,
): Promise<RawSourceRevenue[]> {
  const from = range.from.toISOString();
  const to = range.to.toISOString();
  const currencyFrom = range.prevFrom.toISOString();
  return db.execute(sql`
    WITH selected_currency AS (
      SELECT currency
      FROM ${events}
      WHERE site_id = ${siteId}
        AND type = 'revenue'
        AND currency IS NOT NULL
        AND ts >= ${currencyFrom}
        AND ts < ${to}
      GROUP BY currency
      ORDER BY COUNT(*) DESC, currency ASC
      LIMIT 1
    ),
    attributed_revenue AS (
      SELECT
        event.revenue_amount,
        session.referrer_host,
        session.utm_source,
        session.utm_medium,
        session.utm_campaign,
        session.utm_term,
        session.utm_content,
        session.click_id
      FROM ${events} AS event
      LEFT JOIN ${sessions} AS session
        ON session.site_id = event.site_id
        AND session.session_id = event.session_id
      WHERE event.site_id = ${siteId}
        AND event.type = 'revenue'
        AND event.ts >= ${from}
        AND event.ts < ${to}
        AND event.currency = (SELECT currency FROM selected_currency)
    ),
    dimensions AS (
      SELECT
        'channels'::text AS category,
        ${sql.raw(buildChannelCaseSql())} AS dimension,
        COALESCE(SUM(revenue_amount), 0)::bigint AS revenue,
        COUNT(*) FILTER (WHERE revenue_amount > 0)::int AS payment_count
      FROM attributed_revenue
      GROUP BY 2

      UNION ALL
      SELECT
        'referrers',
        COALESCE(NULLIF(${sql.raw(buildNormalizedHostSql())}, ''), 'Direct'),
        COALESCE(SUM(revenue_amount), 0)::bigint,
        COUNT(*) FILTER (WHERE revenue_amount > 0)::int
      FROM attributed_revenue
      GROUP BY 2

      UNION ALL
      SELECT
        'campaigns',
        COALESCE(NULLIF(BTRIM(utm_campaign), ''), 'Not set'),
        COALESCE(SUM(revenue_amount), 0)::bigint,
        COUNT(*) FILTER (WHERE revenue_amount > 0)::int
      FROM attributed_revenue
      GROUP BY 2

      UNION ALL
      SELECT
        'ai_assistants',
        COALESCE(NULLIF(${sql.raw(buildNormalizedHostSql())}, ''), 'Unknown'),
        COALESCE(SUM(revenue_amount), 0)::bigint,
        COUNT(*) FILTER (WHERE revenue_amount > 0)::int
      FROM attributed_revenue
      WHERE ${sql.raw(buildAiAssistantHostConditionSql())}
      GROUP BY 2
    )
    SELECT category, dimension, revenue, payment_count
    FROM dimensions
    WHERE dimension IS NOT NULL
  `) as PromiseLike<RawSourceRevenue[]>;
}

async function getOverviewEventPanels(
  db: OverviewDatabase,
  siteId: string,
  range: DateRange,
): Promise<RawPanel[]> {
  const from = range.from.toISOString();
  const to = range.to.toISOString();
  return db.execute(sql`
    WITH dimensions AS (
      SELECT
        'pages'::text AS category,
        path AS dimension,
        COUNT(*)::int AS item_count,
        COUNT(DISTINCT visitor_id)::int AS visitors
      FROM ${events}
      WHERE site_id = ${siteId}
        AND type = 'pageview'
        AND ts >= ${from}
        AND ts < ${to}
      GROUP BY path

      UNION ALL
      SELECT
        'custom_events',
        name,
        COUNT(*)::int,
        COUNT(DISTINCT visitor_id)::int
      FROM ${events}
      WHERE site_id = ${siteId}
        AND type = 'custom'
        AND name IS NOT NULL
        AND ts >= ${from}
        AND ts < ${to}
      GROUP BY name
    ),
    ranked AS (
      SELECT
        category,
        dimension,
        item_count,
        visitors,
        SUM(item_count) OVER (PARTITION BY category)::int AS total_count,
        ROW_NUMBER() OVER (PARTITION BY category ORDER BY item_count DESC, dimension ASC)::int AS rank
      FROM dimensions
    )
    SELECT category, dimension, item_count, visitors, total_count
    FROM ranked
    WHERE (category = 'pages' AND rank <= 10)
      OR (category = 'custom_events' AND rank <= 50)
    ORDER BY category, rank
  `) as PromiseLike<RawPanel[]>;
}

async function getRecentPayments(
  db: OverviewDatabase,
  siteId: string,
  range: DateRange,
): Promise<OverviewPayment[]> {
  const rows = (await db.execute(sql`
    WITH recent AS (
      (SELECT event_id, session_id, site_id, ts, revenue_amount, currency
       FROM ${events}
       WHERE site_id = ${siteId} AND type = 'revenue'
         AND ts >= ${range.from.toISOString()} AND ts < ${range.to.toISOString()}
         AND revenue_amount > 0 AND currency IS NOT NULL
       ORDER BY ts DESC, event_id DESC LIMIT 50)
      UNION ALL
      (SELECT event_id, session_id, site_id, ts, revenue_amount, currency
       FROM ${events}
       WHERE site_id = ${siteId} AND type = 'revenue'
         AND ts >= ${range.from.toISOString()} AND ts < ${range.to.toISOString()}
         AND revenue_amount < 0 AND currency IS NOT NULL
       ORDER BY ts DESC, event_id DESC LIMIT 50)
    )
    SELECT recent.event_id, recent.ts, recent.revenue_amount, recent.currency,
      session.referrer_host, session.country
    FROM recent
    LEFT JOIN ${sessions} AS session
      ON session.site_id = recent.site_id AND session.session_id = recent.session_id
    ORDER BY recent.ts DESC, recent.event_id DESC
  `)) as unknown as Array<{
    event_id: string;
    ts: Date | string;
    revenue_amount: number | string;
    currency: string;
    referrer_host: string | null;
    country: string | null;
  }>;
  return rows.map((row) => ({
    id: row.event_id,
    amount: Number(row.revenue_amount),
    currency: row.currency,
    occurredAt: new Date(row.ts).toISOString(),
    source: row.referrer_host
      ? friendlySourceName(row.referrer_host.replace(/^www\./, ""))
      : "Direct",
    host: row.referrer_host,
    country: row.country,
  }));
}

function createEmptyPanels(): OverviewPanels {
  return Object.fromEntries([
    ...SESSION_PANEL_KEYS.map((key) => [key, []]),
    ["pages", []],
  ]) as OverviewPanels;
}
