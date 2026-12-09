import { sql } from "@revtrail/db";
import type { SQL } from "drizzle-orm";
import type { DateRange } from "@/lib/date-range";
import { percentChange } from "@/lib/percent-change";
import { buildChannelCaseSql, buildNormalizedHostSql } from "@/lib/sources";

type RevenueDatabase = {
  execute(query: SQL): PromiseLike<unknown>;
};

export type RevenueTouch = "first" | "last";

export type RevenueMetric = {
  current: number;
  previous: number;
  change: number | null;
};

export type RevenueCurrencyTotal = {
  currency: string;
  current: number;
  previous: number;
  events: number;
};

export type RevenueSourceItem = {
  channel: string;
  referrer: string;
  revenue: number;
  payingCustomers: number;
};

export type RevenueLandingPage = {
  path: string;
  revenue: number;
  payingCustomers: number;
};

export type RecentRevenuePayment = {
  paymentId: string;
  amount: number;
  currency: string;
  kind: "payment" | "refund";
  channel: string;
  referrer: string;
  country: string | null;
  occurredAt: Date;
};

export type RevenueSeriesPoint = {
  day: string;
  timestamp: string;
  label: string;
  revenue: number;
};

export type RevenueDashboardData = {
  hasRevenue: boolean;
  currency: string | null;
  currencies: RevenueCurrencyTotal[];
  visitors: RevenueMetric;
  revenue: RevenueMetric;
  payingCustomers: RevenueMetric;
  conversionRate: RevenueMetric;
  averageRevenuePerCustomer: RevenueMetric;
  series: RevenueSeriesPoint[];
  sources: RevenueSourceItem[];
  landingPages: RevenueLandingPage[];
  recentPayments: RecentRevenuePayment[];
};

type CurrencyRecord = {
  currency: string;
  current_revenue: number | string;
  previous_revenue: number | string;
  current_events: number | string;
  previous_events: number | string;
  current_paying: number | string;
  previous_paying: number | string;
};

type VisitorRecord = { current_visitors: number | string; previous_visitors: number | string };
type SeriesRecord = {
  day: string;
  timestamp: Date | string;
  label: string;
  revenue: number | string;
};
type SourceRecord = {
  channel: string;
  referrer: string;
  revenue: number | string;
  paying_customers: number | string;
};
type LandingPageRecord = {
  path: string;
  revenue: number | string;
  paying_customers: number | string;
};
type RecentRecord = {
  payment_id: string;
  amount: number | string;
  currency: string;
  kind: string;
  channel: string;
  referrer: string;
  country: string | null;
  occurred_at: Date | string;
};

export async function getRevenueDashboardData(
  db: RevenueDatabase,
  siteId: string,
  range: DateRange,
  timezone: string,
  touch: RevenueTouch = "last",
): Promise<RevenueDashboardData> {
  const [currencyRows, visitorRows] = await Promise.all([
    getCurrencyTotals(db, siteId, range),
    getVisitorTotals(db, siteId, range),
  ]);

  const currencyTotals = currencyRows.map((row) => ({
    currency: row.currency.trim(),
    current: Number(row.current_revenue),
    previous: Number(row.previous_revenue),
    events: Number(row.current_events),
    previousEvents: Number(row.previous_events),
    currentPaying: Number(row.current_paying),
    previousPaying: Number(row.previous_paying),
  }));
  const currency =
    [...currencyTotals].sort(
      (left, right) =>
        right.events - left.events ||
        right.previousEvents - left.previousEvents ||
        left.currency.localeCompare(right.currency),
    )[0]?.currency ?? null;
  const currentVisitors = Number(visitorRows[0]?.current_visitors ?? 0);
  const previousVisitors = Number(visitorRows[0]?.previous_visitors ?? 0);
  const primaryCurrency = currencyTotals.find((item) => item.currency === currency);
  const currentRevenue = primaryCurrency?.current ?? 0;
  const previousRevenue = primaryCurrency?.previous ?? 0;
  const currentPaying = primaryCurrency?.currentPaying ?? 0;
  const previousPaying = primaryCurrency?.previousPaying ?? 0;
  const currentConversion = currentVisitors > 0 ? currentPaying / currentVisitors : 0;
  const previousConversion = previousVisitors > 0 ? previousPaying / previousVisitors : 0;
  const currentAverage = currentPaying > 0 ? currentRevenue / currentPaying : 0;
  const previousAverage = previousPaying > 0 ? previousRevenue / previousPaying : 0;

  const [series, sources, landingPages, recentPayments] = currency
    ? await Promise.all([
        getRevenueSeries(db, siteId, range, timezone, currency),
        getRevenueBySource(db, siteId, range, currency, touch),
        getRevenueLandingPages(db, siteId, range, currency),
        getRecentRevenuePayments(db, siteId, range),
      ])
    : [[], [], [], []];

  return {
    hasRevenue: currencyTotals.some((item) => item.events > 0),
    currency,
    currencies: currencyTotals.map(({ currency: code, current, previous, events }) => ({
      currency: code,
      current,
      previous,
      events,
    })),
    visitors: metric(currentVisitors, previousVisitors),
    revenue: metric(currentRevenue, previousRevenue),
    payingCustomers: metric(currentPaying, previousPaying),
    conversionRate: metric(currentConversion, previousConversion),
    averageRevenuePerCustomer: metric(currentAverage, previousAverage),
    series,
    sources,
    landingPages,
    recentPayments,
  };
}

async function getCurrencyTotals(
  db: RevenueDatabase,
  siteId: string,
  range: DateRange,
): Promise<CurrencyRecord[]> {
  const from = range.from.toISOString();
  const to = range.to.toISOString();
  const prevFrom = range.prevFrom.toISOString();
  const prevTo = range.prevTo.toISOString();
  const query = sql`
    WITH scoped_revenue AS (
      SELECT
        currency,
        visitor_id,
        revenue_amount,
        CASE WHEN ts >= ${from} AND ts < ${to} THEN 'current' ELSE 'previous' END AS period
      FROM events
      WHERE site_id = ${siteId}
        AND type = 'revenue'
        AND revenue_amount IS NOT NULL
        AND currency IS NOT NULL
        AND (
          (ts >= ${from} AND ts < ${to})
          OR (ts >= ${prevFrom} AND ts < ${prevTo})
        )
    ), visitor_totals AS (
      SELECT period, currency, visitor_id, SUM(revenue_amount)::bigint AS net
      FROM scoped_revenue
      GROUP BY period, currency, visitor_id
    ), event_totals AS (
      SELECT
        currency,
        COUNT(*) FILTER (WHERE period = 'current')::int AS current_events,
        COUNT(*) FILTER (WHERE period = 'previous')::int AS previous_events,
        COALESCE(SUM(revenue_amount) FILTER (WHERE period = 'current'), 0)::bigint AS current_revenue,
        COALESCE(SUM(revenue_amount) FILTER (WHERE period = 'previous'), 0)::bigint AS previous_revenue
      FROM scoped_revenue
      GROUP BY currency
    ), paying_totals AS (
      SELECT
        currency,
        COUNT(*) FILTER (WHERE period = 'current' AND net > 0 AND visitor_id <> 'unattributed')::int AS current_paying,
        COUNT(*) FILTER (WHERE period = 'previous' AND net > 0 AND visitor_id <> 'unattributed')::int AS previous_paying
      FROM visitor_totals
      GROUP BY currency
    )
    SELECT
      event_totals.currency,
      event_totals.current_revenue,
      event_totals.previous_revenue,
      event_totals.current_events,
      event_totals.previous_events,
      COALESCE(paying_totals.current_paying, 0)::int AS current_paying,
      COALESCE(paying_totals.previous_paying, 0)::int AS previous_paying
    FROM event_totals
    LEFT JOIN paying_totals USING (currency)
    ORDER BY event_totals.current_events DESC, event_totals.previous_events DESC, event_totals.currency
  `;

  return (await db.execute(query)) as unknown as CurrencyRecord[];
}

async function getVisitorTotals(
  db: RevenueDatabase,
  siteId: string,
  range: DateRange,
): Promise<VisitorRecord[]> {
  const query = sql`
    SELECT
      COUNT(DISTINCT visitor_id) FILTER (
        WHERE started_at >= ${range.from.toISOString()} AND started_at < ${range.to.toISOString()}
      )::int AS current_visitors,
      COUNT(DISTINCT visitor_id) FILTER (
        WHERE started_at >= ${range.prevFrom.toISOString()} AND started_at < ${range.prevTo.toISOString()}
      )::int AS previous_visitors
    FROM sessions
    WHERE site_id = ${siteId}
      AND (
        (started_at >= ${range.from.toISOString()} AND started_at < ${range.to.toISOString()})
        OR (started_at >= ${range.prevFrom.toISOString()} AND started_at < ${range.prevTo.toISOString()})
      )
  `;

  return (await db.execute(query)) as unknown as VisitorRecord[];
}

async function getRevenueSeries(
  db: RevenueDatabase,
  siteId: string,
  range: DateRange,
  timezone: string,
  currency: string,
): Promise<RevenueSeriesPoint[]> {
  const query = sql`
    WITH days AS (
      SELECT generate_series(
        (${range.from.toISOString()}::timestamptz AT TIME ZONE ${timezone})::date,
        ((${range.to.toISOString()}::timestamptz - interval '1 microsecond') AT TIME ZONE ${timezone})::date,
        interval '1 day'
      )::date AS day
    ), daily_revenue AS (
      SELECT
        (ts AT TIME ZONE ${timezone})::date AS day,
        SUM(revenue_amount)::bigint AS revenue
      FROM events
      WHERE site_id = ${siteId}
        AND type = 'revenue'
        AND currency = ${currency}
        AND ts >= ${range.from.toISOString()}
        AND ts < ${range.to.toISOString()}
      GROUP BY 1
    )
    SELECT
      to_char(days.day, 'YYYY-MM-DD') AS day,
      days.day::timestamp AT TIME ZONE ${timezone} AS timestamp,
      to_char(days.day, 'Mon DD') AS label,
      COALESCE(daily_revenue.revenue, 0)::bigint AS revenue
    FROM days
    LEFT JOIN daily_revenue USING (day)
    ORDER BY days.day
  `;
  const records = (await db.execute(query)) as unknown as SeriesRecord[];
  return records.map((record) => ({
    ...record,
    timestamp:
      record.timestamp instanceof Date
        ? record.timestamp.toISOString()
        : new Date(record.timestamp).toISOString(),
    revenue: Number(record.revenue),
  }));
}

async function getRevenueBySource(
  db: RevenueDatabase,
  siteId: string,
  range: DateRange,
  currency: string,
  touch: RevenueTouch,
): Promise<RevenueSourceItem[]> {
  const attribution = attributionColumns(touch);
  const query = sql`
    WITH attributed_revenue AS (
      SELECT
        event.visitor_id,
        event.revenue_amount,
        ${attribution},
        COALESCE(session.country, NULL) AS country
      FROM events AS event
      LEFT JOIN sessions AS session
        ON session.site_id = event.site_id AND session.session_id = event.session_id
      LEFT JOIN visitors AS visitor
        ON visitor.site_id = event.site_id AND visitor.visitor_id = event.visitor_id
      WHERE event.site_id = ${siteId}
        AND event.type = 'revenue'
        AND event.currency = ${currency}
        AND event.ts >= ${range.from.toISOString()}
        AND event.ts < ${range.to.toISOString()}
    ), classified AS (
      SELECT
        visitor_id,
        revenue_amount,
        CASE WHEN visitor_id = 'unattributed' THEN 'Unattributed'
             ELSE ${sql.raw(buildChannelCaseSql())} END AS channel,
        CASE WHEN visitor_id = 'unattributed' THEN 'Unattributed'
             ELSE COALESCE(NULLIF(${sql.raw(buildNormalizedHostSql())}, ''), 'Direct') END AS referrer
      FROM attributed_revenue
    ), visitor_source_totals AS (
      SELECT channel, referrer, visitor_id, SUM(revenue_amount)::bigint AS net
      FROM classified
      GROUP BY channel, referrer, visitor_id
    )
    SELECT
      channel,
      referrer,
      COALESCE(SUM(net), 0)::bigint AS revenue,
      COUNT(*) FILTER (WHERE net > 0 AND visitor_id <> 'unattributed')::int AS paying_customers
    FROM visitor_source_totals
    GROUP BY channel, referrer
    ORDER BY revenue DESC, paying_customers DESC, channel ASC, referrer ASC
    LIMIT 20
  `;
  const records = (await db.execute(query)) as unknown as SourceRecord[];
  return records.map((record) => ({
    channel: record.channel,
    referrer: record.referrer,
    revenue: Number(record.revenue),
    payingCustomers: Number(record.paying_customers),
  }));
}

async function getRevenueLandingPages(
  db: RevenueDatabase,
  siteId: string,
  range: DateRange,
  currency: string,
): Promise<RevenueLandingPage[]> {
  const query = sql`
    WITH visitor_pages AS (
      SELECT
        event.visitor_id,
        session.entry_path AS path,
        SUM(event.revenue_amount)::bigint AS net
      FROM events AS event
      JOIN sessions AS session
        ON session.site_id = event.site_id AND session.session_id = event.session_id
      WHERE event.site_id = ${siteId}
        AND event.type = 'revenue'
        AND event.currency = ${currency}
        AND event.ts >= ${range.from.toISOString()}
        AND event.ts < ${range.to.toISOString()}
      GROUP BY event.visitor_id, session.entry_path
    )
    SELECT
      path,
      COALESCE(SUM(net), 0)::bigint AS revenue,
      COUNT(*) FILTER (WHERE net > 0 AND visitor_id <> 'unattributed')::int AS paying_customers
    FROM visitor_pages
    GROUP BY path
    ORDER BY revenue DESC, paying_customers DESC, path ASC
    LIMIT 10
  `;
  const records = (await db.execute(query)) as unknown as LandingPageRecord[];
  return records.map((record) => ({
    path: record.path,
    revenue: Number(record.revenue),
    payingCustomers: Number(record.paying_customers),
  }));
}

async function getRecentRevenuePayments(
  db: RevenueDatabase,
  siteId: string,
  range: DateRange,
): Promise<RecentRevenuePayment[]> {
  const query = sql`
    WITH attributed AS (
      SELECT
        event.payment_id,
        event.revenue_amount AS amount,
        event.currency,
        event.ts AS occurred_at,
        event.visitor_id,
        COALESCE(session.country, NULL) AS country,
        COALESCE(session.referrer_host, '') AS referrer_host,
        COALESCE(session.utm_source, '') AS utm_source,
        COALESCE(session.utm_medium, '') AS utm_medium,
        COALESCE(session.utm_campaign, '') AS utm_campaign,
        COALESCE(session.utm_term, '') AS utm_term,
        COALESCE(session.utm_content, '') AS utm_content,
        COALESCE(session.click_id, '') AS click_id
      FROM events AS event
      LEFT JOIN sessions AS session
        ON session.site_id = event.site_id AND session.session_id = event.session_id
      WHERE event.site_id = ${siteId}
        AND event.type = 'revenue'
        AND event.ts >= ${range.from.toISOString()}
        AND event.ts < ${range.to.toISOString()}
    )
    SELECT
      payment_id,
      amount,
      currency,
      CASE WHEN amount < 0 OR payment_id LIKE 'refund:%' THEN 'refund' ELSE 'payment' END AS kind,
      CASE WHEN visitor_id = 'unattributed' THEN 'Unattributed'
           ELSE ${sql.raw(buildChannelCaseSql())} END AS channel,
      CASE WHEN visitor_id = 'unattributed' THEN 'Unattributed'
           ELSE COALESCE(NULLIF(${sql.raw(buildNormalizedHostSql())}, ''), 'Direct') END AS referrer,
      country,
      occurred_at
    FROM attributed
    ORDER BY occurred_at DESC, payment_id ASC
    LIMIT 20
  `;
  const records = (await db.execute(query)) as unknown as RecentRecord[];
  return records.map((record) => ({
    paymentId: record.payment_id,
    amount: Number(record.amount),
    currency: record.currency.trim(),
    kind: record.kind === "refund" ? "refund" : "payment",
    channel: record.channel,
    referrer: record.referrer,
    country: record.country,
    occurredAt:
      record.occurred_at instanceof Date ? record.occurred_at : new Date(record.occurred_at),
  }));
}

function attributionColumns(touch: RevenueTouch): SQL {
  if (touch === "first") {
    return sql`
      COALESCE(visitor.first_referrer_host, '') AS referrer_host,
      COALESCE(visitor.first_utm_source, '') AS utm_source,
      COALESCE(visitor.first_utm_medium, '') AS utm_medium,
      COALESCE(visitor.first_utm_campaign, '') AS utm_campaign,
      '' AS utm_term,
      '' AS utm_content,
      '' AS click_id
    `;
  }
  return sql`
    COALESCE(session.referrer_host, '') AS referrer_host,
    COALESCE(session.utm_source, '') AS utm_source,
    COALESCE(session.utm_medium, '') AS utm_medium,
    COALESCE(session.utm_campaign, '') AS utm_campaign,
    COALESCE(session.utm_term, '') AS utm_term,
    COALESCE(session.utm_content, '') AS utm_content,
    COALESCE(session.click_id, '') AS click_id
  `;
}

function metric(current: number, previous: number): RevenueMetric {
  return { current, previous, change: percentChange(current, previous) };
}
