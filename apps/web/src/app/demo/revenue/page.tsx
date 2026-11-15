import { DemoUnavailable } from "@/components/dashboard/demo-unavailable";
import { RevenueView } from "@/components/dashboard/revenue/revenue-view";
import { getDateRange, parseDateRange } from "@/lib/date-range";
import { getCachedDemoRevenue } from "@/lib/demo-data";
import type { RevenueTouch } from "@/lib/queries/revenue";
import { getDemoSite } from "@/lib/site-access";

export default async function DemoRevenuePage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; touch?: string }>;
}) {
  const [site, query] = await Promise.all([getDemoSite(), searchParams]);
  if (!site) return <DemoUnavailable />;

  const rangeKey = parseDateRange(query.range);
  const range = getDateRange(rangeKey, site.timezone);
  const touch: RevenueTouch = query.touch === "first" ? "first" : "last";
  const data = await getCachedDemoRevenue(site, { rangeKey, touch });

  return (
    <RevenueView
      site={{ id: site.id, name: site.name, domain: site.domain }}
      range={range}
      rangeKey={rangeKey}
      touch={touch}
      data={data}
      routeBasePath="/demo"
    />
  );
}
