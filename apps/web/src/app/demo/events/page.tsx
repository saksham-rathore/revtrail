import { DemoUnavailable } from "@/components/dashboard/demo-unavailable";
import { EventsView } from "@/components/dashboard/events/events-view";
import { getDateRange, parseDateRange } from "@/lib/date-range";
import { getCachedDemoEvents } from "@/lib/demo-data";
import { getDemoSite } from "@/lib/site-access";

type SearchParams = { range?: string; event?: string; limit?: string };

export default async function DemoEventsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [site, query] = await Promise.all([getDemoSite(), searchParams]);
  if (!site) return <DemoUnavailable />;

  const rangeKey = parseDateRange(query.range);
  const range = getDateRange(rangeKey, site.timezone);
  const limit = query.limit === "50" ? 50 : 10;
  const selectedEventName =
    typeof query.event === "string" && query.event.length <= 64 ? query.event : null;
  const { overview, series, properties } = await getCachedDemoEvents(site, {
    rangeKey,
    eventName: selectedEventName,
    limit,
  });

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
      routeBasePath="/demo"
    />
  );
}
