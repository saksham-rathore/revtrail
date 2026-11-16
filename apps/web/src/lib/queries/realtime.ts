import { sql } from "@revtrail/db";

export { flagEmoji } from "@/lib/flag-emoji";

type Database = Awaited<ReturnType<typeof import("@/lib/db").getDb>>;

export type PageviewMinute = { minuteMs: number; label: string; count: number };
export type RealtimeEventType =
  | "pageview"
  | "custom"
  | "engagement"
  | "identify"
  | "revenue"
  | "other";
export type RealtimeEvent = {
  id: string;
  type: RealtimeEventType;
  path: string;
  name: string | null;
  amount: number | null;
  currency: string | null;
  ts: string;
  country: string | null;
  device: string | null;
  browser: string | null;
};

type RawRealtimeEvent = Omit<RealtimeEvent, "type" | "amount"> & {
  type: string;
  amount: number | string | null;
};

export type RealtimeSnapshot = {
  onlineVisitors: number;
  pageviews: number;
  pageviewMinutes: PageviewMinute[];
  topPages: { path: string; count: number }[];
  topSources: { source: string; visitors: number }[];
  countries: { code: string; name: string; visitors: number }[];
  events: RealtimeEvent[];
  lastEventAt: string | null;
  updatedAt: string;
};

type RawSnapshot = {
  nowMs: number | string;
  onlineVisitors: number | string;
  pageviews: number | string;
  minutes: { minuteMs: number | string; count: number | string }[] | null;
  topPages: { path: string; count: number | string }[] | null;
  topSources: { source: string; visitors: number | string }[] | null;
  countries: { code: string; visitors: number | string }[] | null;
  events: RawRealtimeEvent[] | null;
  lastEventAt: Date | string | null;
};

/** Fill the current and previous 29 minute slots from a sparse aggregate result. */
export function fillPageviewMinutes(
  now: Date,
  values: readonly { minuteMs: number | string; count: number | string }[],
  timezone = "UTC",
): PageviewMinute[] {
  const minuteMs = 60_000;
  const currentMinute = Math.floor(now.getTime() / minuteMs) * minuteMs;
  const counts = new Map(
    values.map((value) => [
      Math.floor(Number(value.minuteMs) / minuteMs) * minuteMs,
      Number(value.count),
    ]),
  );
  const formatter = new Intl.DateTimeFormat("en", {
    timeZone: timezone,
    hour: "numeric",
    minute: "2-digit",
  });

  return Array.from({ length: 30 }, (_, index) => {
    const timestamp = currentMinute - (29 - index) * minuteMs;
    return {
      minuteMs: timestamp,
      label: formatter.format(timestamp),
      count: counts.get(timestamp) ?? 0,
    };
  });
}

export async function getRealtimeSnapshot(
  db: Database,
  siteId: string,
  siteCreatedAt: Date,
  timezone: string,
  now = new Date(),
): Promise<RealtimeSnapshot> {
  const siteCreatedAtIso = siteCreatedAt.toISOString();
  const nowIso = now.toISOString();
  const [row] = await db.execute<RawSnapshot>(sql`
    with recent_events as materialized (
      select
        e.event_id,
        e.visitor_id,
        e.session_id,
        e.ts,
        e.type,
        e.name,
        e.path,
        e.revenue_amount,
        e.currency,
        s.referrer_host,
        nullif(trim(s.country), '') as country,
        s.device,
        s.browser
      from events e
      left join sessions s on s.site_id = e.site_id and s.session_id = e.session_id
      where e.site_id = ${siteId}
        and e.ts > ${nowIso}::timestamptz - interval '30 minutes'
        and e.ts <= ${nowIso}::timestamptz
    ),
    pageview_buckets as (
      select
        (floor(extract(epoch from date_trunc('minute', ts)) * 1000))::bigint as minute_ms,
        count(*)::int as count
      from recent_events
      where type = 'pageview'
      group by 1
    ),
    last_event as (
      select ts
      from events
      where site_id = ${siteId}
        and ts >= ${siteCreatedAtIso}
        and ts <= ${nowIso}::timestamptz
      order by ts desc
      limit 1
    )
    select
      (floor(extract(epoch from ${nowIso}::timestamptz) * 1000))::bigint as "nowMs",
      (select count(distinct visitor_id)::int from recent_events where ts > ${nowIso}::timestamptz - interval '5 minutes') as "onlineVisitors",
      (select count(*)::int from recent_events where type = 'pageview') as pageviews,
      coalesce((
        select jsonb_agg(jsonb_build_object('minuteMs', minute_ms, 'count', count) order by minute_ms)
        from pageview_buckets
      ), '[]'::jsonb) as minutes,
      coalesce((
        select jsonb_agg(jsonb_build_object('path', path, 'count', count) order by count desc, path asc)
        from (
          select path, count(*)::int as count
          from recent_events
          where type = 'pageview'
          group by path
          order by count desc, path asc
          limit 10
        ) ranked_pages
      ), '[]'::jsonb) as "topPages",
      coalesce((
        select jsonb_agg(jsonb_build_object('source', source, 'visitors', visitors) order by visitors desc, source asc)
        from (
          select
            case
              when regexp_replace(lower(referrer_host), '^www\\.', '') in (
                'chatgpt.com', 'chat.openai.com', 'perplexity.ai', 'claude.ai',
                'gemini.google.com', 'copilot.microsoft.com', 'you.com', 'phind.com'
              ) then 'AI assistants'
              else coalesce(nullif(regexp_replace(lower(referrer_host), '^www\\.', ''), ''), 'Direct')
            end as source,
            count(distinct visitor_id)::int as visitors
          from recent_events
          where type = 'pageview'
          group by source
          order by visitors desc, source asc
          limit 10
        ) ranked_sources
      ), '[]'::jsonb) as "topSources",
      coalesce((
        select jsonb_agg(jsonb_build_object('code', code, 'visitors', visitors) order by visitors desc, code asc)
        from (
          select coalesce(country, 'ZZ') as code, count(distinct visitor_id)::int as visitors
          from recent_events
          group by country
          order by visitors desc, code asc
          limit 10
        ) ranked_countries
      ), '[]'::jsonb) as countries,
      coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', event_id,
          'type', type,
          'path', path,
          'name', name,
          'amount', revenue_amount,
          'currency', currency,
          'ts', ts,
          'country', country,
          'device', device,
          'browser', browser
        ) order by ts desc)
        from (
          select * from recent_events order by ts desc limit 50
        ) latest_events
      ), '[]'::jsonb) as events,
      (select ts from last_event) as "lastEventAt"
  `);

  const snapshotNow = new Date(Number(row?.nowMs ?? now.getTime()));
  const countries = (row?.countries ?? []).map(({ code, visitors }) => ({
    code,
    name: countryName(code),
    visitors: Number(visitors),
  }));

  return {
    onlineVisitors: Number(row?.onlineVisitors ?? 0),
    pageviews: Number(row?.pageviews ?? 0),
    pageviewMinutes: fillPageviewMinutes(snapshotNow, row?.minutes ?? [], timezone),
    topPages: (row?.topPages ?? []).map(({ path, count }) => ({ path, count: Number(count) })),
    topSources: (row?.topSources ?? []).map(({ source, visitors }) => ({
      source,
      visitors: Number(visitors),
    })),
    countries,
    events: (row?.events ?? []).map(normalizeRealtimeEvent),
    lastEventAt: row?.lastEventAt ? toIsoString(row.lastEventAt) : null,
    updatedAt: snapshotNow.toISOString(),
  };
}

export function normalizeRealtimeEvent(event: RawRealtimeEvent): RealtimeEvent {
  return {
    ...event,
    type: mapRealtimeEventType(event.type),
    amount: event.amount === null ? null : Number(event.amount),
    currency: event.currency?.trim() || null,
    ts: toIsoString(event.ts),
  };
}

export function mapRealtimeEventType(type: string): RealtimeEventType {
  switch (type) {
    case "pageview":
    case "custom":
    case "engagement":
    case "identify":
    case "revenue":
      return type;
    default:
      return "other";
  }
}

function countryName(code: string): string {
  if (code === "ZZ") return "Unknown";
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

function toIsoString(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}
