import { RevenueView } from "@/components/dashboard/revenue/revenue-view";
import { getDateRange, parseDateRange } from "@/lib/date-range";
import { getDb } from "@/lib/db";
import { getRevenueDashboardData, type RevenueTouch } from "@/lib/queries/revenue";
import { requireSite } from "@/lib/site-access";

type PageProps = {
  params: Promise<{ siteId: string }>;
  searchParams: Promise<{ range?: string; touch?: string }>;
};

export default async function RevenuePage({ params, searchParams }: PageProps) {
  const [{ siteId }, query] = await Promise.all([params, searchParams]);
  const site = await requireSite(siteId);
  const rangeKey = parseDateRange(query.range);
  const range = getDateRange(rangeKey, site.timezone);
  const touch: RevenueTouch = query.touch === "first" ? "first" : "last";
  const data = await getRevenueDashboardData(await getDb(), site.id, range, site.timezone, touch);

  return (
    <RevenueView
      site={{ id: site.id, name: site.name, domain: site.domain }}
      range={range}
      rangeKey={rangeKey}
      touch={touch}
      data={data}
    />
  );
}
