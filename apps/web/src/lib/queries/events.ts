import { sql } from "@revtrail/db";
import type { DateRange } from "@/lib/date-range";

export { percentChange } from "@/lib/percent-change";

type Database = Awaited<ReturnType<typeof import("@/lib/db").getDb>>;

export type EventSummary = {
  name: string;
  count: number;
  uniqueVisitors: number;
  previousCount: number;
};

export type EventOverview = {
  totalVisitors: number;
  totalEvents: number;
  previousTotalEvents: number;
  uniqueVisitors: number;
  previousUniqueVisitors: number;
  averageTimeOnPageMs: number | null;
  events: EventSummary[];
  hasMore: boolean;
};

export type EventBucket = { timestamp: string; label: string; count: number };
export type PropertyBreakdown = { key: string; values: { value: string; count: number }[] };

type RawOverview = {
  totalVisitors: number | string;
  totalEvents: number | string;
  previousTotalEvents: number | string;
  uniqueVisitors: number | string;
  previousUniqueVisitors: number | string;
  averageTimeOnPageMs: number | string | null;
  events:
    | {
        name: string;
        count: number | string;
        uniqueVisitors: number | string;
        previousCount: number | string;
      }[]
    | null;
};

export async function getEventsOverview(
  db: Database,
  siteId: string,
  range: DateRange,
  limit: 10 | 50 = 10,
): Promise<EventOverview> {
  const from = range.from.toISOString();
  const to = range.to.toISOString();
  const prevFrom = range.prevFrom.toISOString();
  const prevTo = range.prevTo.toISOString();
  const queryLimit = limit === 10 ? 11 : 50;
  const [row] = await db.execute<RawOverview>(sql`
    with scoped_custom_events as materialized (
      select ts, name, visitor_id
      from events
      where site_id = ${siteId}
        and type = 'custom'
        and ts >= ${prevFrom}
        and ts < ${to}
    ), event_totals as (
      select
        count(*) filter (where ts >= ${from} and ts < ${to})::int as "totalEvents",
        count(*) filter (where ts >= ${prevFrom} and ts < ${prevTo})::int as "previousTotalEvents",
        count(distinct visitor_id) filter (where ts >= ${from} and ts < ${to})::int as "uniqueVisitors",
        count(distinct visitor_id) filter (where ts >= ${prevFrom} and ts < ${prevTo})::int as "previousUniqueVisitors"
      from scoped_custom_events
    ), event_counts as (
      select
        name,
        count(*) filter (where ts >= ${from} and ts < ${to})::int as count,
        count(distinct visitor_id) filter (where ts >= ${from} and ts < ${to})::int as "uniqueVisitors",
        count(*) filter (where ts >= ${prevFrom} and ts < ${prevTo})::int as "previousCount"
      from scoped_custom_events
      where name is not null
      group by name
    )
    select
      event_totals."totalEvents",
      event_totals."previousTotalEvents",
      event_totals."uniqueVisitors",
      event_totals."previousUniqueVisitors",
      (select count(distinct visitor_id)::int from sessions
        where site_id = ${siteId} and started_at >= ${from} and started_at < ${to}) as "totalVisitors",
      (select round(avg(duration_ms))::int from events
        where site_id = ${siteId} and type = 'engagement'
          and duration_ms is not null and ts >= ${from} and ts < ${to}) as "averageTimeOnPageMs",
      coalesce((
        select jsonb_agg(jsonb_build_object(
          'name', name,
          'count', count,
          'uniqueVisitors', "uniqueVisitors",
          'previousCount', "previousCount"
        ) order by count desc, name asc)
        from (
          select * from event_counts
          where count > 0
          order by count desc, name asc
          limit ${queryLimit}
        ) ranked_events
      ), '[]'::jsonb) as events
    from event_totals
  `);

  const listedEvents = (row?.events ?? []).map((event) => ({
    name: event.name,
    count: Number(event.count),
    uniqueVisitors: Number(event.uniqueVisitors),
    previousCount: Number(event.previousCount),
  }));

  return {
    totalVisitors: Number(row?.totalVisitors ?? 0),
    totalEvents: Number(row?.totalEvents ?? 0),
    previousTotalEvents: Number(row?.previousTotalEvents ?? 0),
    uniqueVisitors: Number(row?.uniqueVisitors ?? 0),
    previousUniqueVisitors: Number(row?.previousUniqueVisitors ?? 0),
    averageTimeOnPageMs: row?.averageTimeOnPageMs == null ? null : Number(row.averageTimeOnPageMs),
    events: listedEvents.slice(0, limit),
    hasMore: limit === 10 && listedEvents.length > 10,
  };
}

export async function getEventSeries(
  db: Database,
  siteId: string,
  range: DateRange,
  timezone: string,
  eventName: string,
): Promise<EventBucket[]> {
  const from = range.from.toISOString();
  const to = range.to.toISOString();
  const unit = range.bucket;
  const step = unit === "hour" ? "interval '1 hour'" : "interval '1 day'";
  const labelFormat = unit === "hour" ? "HH24:00" : "Mon DD";
  const rows = await db.execute<{
    timestamp: Date | string;
    label: string;
    count: number | string;
  }>(sql`
    with buckets as (
      select generate_series(
        date_trunc(${unit}, ${from}::timestamptz at time zone ${timezone}),
        date_trunc(${unit}, (${to}::timestamptz - interval '1 millisecond') at time zone ${timezone}),
        ${sql.raw(step)}
      ) as bucket
    ),
    event_counts as (
      select date_trunc(${unit}, ts at time zone ${timezone}) as bucket, count(*)::int as count
      from events
      where site_id = ${siteId} and type = 'custom' and name = ${eventName}
        and ts >= ${from} and ts < ${to}
      group by 1
    )
    select
      buckets.bucket at time zone ${timezone} as timestamp,
      to_char(buckets.bucket, ${labelFormat}) as label,
      coalesce(event_counts.count, 0)::int as count
    from buckets left join event_counts using (bucket)
    order by buckets.bucket
  `);

  return rows.map(({ timestamp, label, count }) => ({
    timestamp:
      timestamp instanceof Date ? timestamp.toISOString() : new Date(timestamp).toISOString(),
    label,
    count: Number(count),
  }));
}

export async function getEventProperties(
  db: Database,
  siteId: string,
  range: DateRange,
  eventName: string,
): Promise<PropertyBreakdown[]> {
  const from = range.from.toISOString();
  const to = range.to.toISOString();
  const rows = await db.execute<{
    key: string;
    value: string;
    count: number | string;
    keyCount: number | string;
    keyRank: number | string;
    valueRank: number | string;
  }>(sql`
    with property_values as (
      select property.key, property.value
      from events
      cross join lateral jsonb_each_text(coalesce(props, '{}'::jsonb)) as property(key, value)
      where site_id = ${siteId} and type = 'custom' and name = ${eventName}
        and ts >= ${from} and ts < ${to}
    ),
    value_counts as (
      select key, value, count(*)::int as count
      from property_values
      group by key, value
    ),
    key_counts as (
      select key, sum(count)::int as key_count
      from value_counts
      group by key
    ),
    ranked_keys as (
      select key, key_count, row_number() over (order by key_count desc, key asc)::int as key_rank
      from key_counts
    ),
    ranked_values as (
      select key, value, count,
        row_number() over (partition by key order by count desc, value asc)::int as value_rank
      from value_counts
    )
    select ranked_values.key, ranked_values.value, ranked_values.count,
      ranked_keys.key_count as "keyCount", ranked_keys.key_rank as "keyRank", ranked_values.value_rank as "valueRank"
    from ranked_values join ranked_keys using (key)
    where ranked_keys.key_rank <= 10 and ranked_values.value_rank <= 10
    order by ranked_keys.key_rank, ranked_values.value_rank
  `);

  const properties: PropertyBreakdown[] = [];
  for (const row of rows) {
    let property = properties.find(({ key }) => key === row.key);
    if (!property) {
      property = { key: row.key, values: [] };
      properties.push(property);
    }
    property.values.push({ value: row.value, count: Number(row.count) });
  }
  return properties;
}
