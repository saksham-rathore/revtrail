import { Suspense } from "react";
import { DemoUnavailable } from "@/components/dashboard/demo-unavailable";
import { OverviewSkeleton } from "@/components/dashboard/overview/overview-skeleton";
import { OverviewView } from "@/components/dashboard/overview/overview-view";
import { getDateRange, parseDateRange } from "@/lib/date-range";
import { getCachedDemoOverview } from "@/lib/demo-data";
import { getDemoSite } from "@/lib/site-access";

export default async function DemoOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const [site, query] = await Promise.all([getDemoSite(), searchParams]);
  if (!site) return <DemoUnavailable />;

  const rangeKey = parseDateRange(query.range);
  const range = getDateRange(rangeKey, site.timezone);

  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <DemoOverviewContent site={site} range={range} rangeKey={rangeKey} />
    </Suspense>
  );
}

async function DemoOverviewContent({
  site,
  range,
  rangeKey,
}: {
  site: NonNullable<Awaited<ReturnType<typeof getDemoSite>>>;
  range: ReturnType<typeof getDateRange>;
  rangeKey: ReturnType<typeof parseDateRange>;
}) {
  const data = await getCachedDemoOverview(site, rangeKey);
  return (
    <OverviewView
      site={{ id: site.id, name: site.name, domain: site.domain, timezone: site.timezone }}
      range={range}
      rangeKey={rangeKey}
      data={data}
      apiBasePath="/api/demo/realtime"
      routeBasePath="/demo"
    />
  );
}
