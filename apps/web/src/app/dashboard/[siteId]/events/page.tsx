import { EventsView } from "@/components/dashboard/events/events-view";
import { getDateRange, parseDateRange } from "@/lib/date-range";
import { getDb } from "@/lib/db";
import { getEventProperties, getEventSeries, getEventsOverview } from "@/lib/queries/events";
import { requireSite } from "@/lib/site-access";

type PageProps = {
  params: Promise<{ siteId: string }>;
  searchParams: Promise<{ range?: string; event?: string; limit?: string }>;
};

export default async function EventsPage({ params, searchParams }: PageProps) {
  const [{ siteId }, query] = await Promise.all([params, searchParams]);
  const site = await requireSite(siteId);
  const db = await getDb();
  const rangeKey = parseDateRange(query.range);
  const range = getDateRange(rangeKey, site.timezone);
  const limit = query.limit === "50" ? 50 : 10;
  const selectedEventName =
    typeof query.event === "string" && query.event.length <= 64 ? query.event : null;

  const [overview, series, properties] = await Promise.all([
    getEventsOverview(db, site.id, range, limit),
    selectedEventName
      ? getEventSeries(db, site.id, range, site.timezone, selectedEventName)
      : Promise.resolve(null),
    selectedEventName
      ? getEventProperties(db, site.id, range, selectedEventName)
      : Promise.resolve([]),
  ]);

  return (
    <EventsView
      site={{ id: site.id, name: site.name, domain: site.domain }}
      range={range}
      rangeKey={rangeKey}
      overview={overview}
      limit={limit}
      selectedEventName={selectedEventName}
      series={series}
      properties={properties}
    />
  );
}
