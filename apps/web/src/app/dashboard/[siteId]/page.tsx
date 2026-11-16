import { Suspense } from "react";
import { OverviewSkeleton } from "@/components/dashboard/overview/overview-skeleton";
import { OverviewView } from "@/components/dashboard/overview/overview-view";
import { getDateRange, parseDateRange } from "@/lib/date-range";
import { getDb } from "@/lib/db";
import { getOverviewData } from "@/lib/queries/overview";
import { requireSite } from "@/lib/site-access";

export default async function OverviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ siteId: string }>;
  searchParams: Promise<{ range?: string }>;
}) {
  const [{ siteId }, query] = await Promise.all([params, searchParams]);
  const site = await requireSite(siteId);
  const rangeKey = parseDateRange(query.range);
  const range = getDateRange(rangeKey, site.timezone);

  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <SiteOverviewContent site={site} range={range} rangeKey={rangeKey} />
    </Suspense>
  );
}

async function SiteOverviewContent({
  site,
  range,
  rangeKey,
}: {
  site: Awaited<ReturnType<typeof requireSite>>;
  range: ReturnType<typeof getDateRange>;
  rangeKey: ReturnType<typeof parseDateRange>;
}) {
  const db = await getDb();
  const data = await getOverviewData(db, site.id, range, site.timezone);
  return (
    <OverviewView
      site={{ id: site.id, name: site.name, domain: site.domain, timezone: site.timezone }}
      range={range}
      rangeKey={rangeKey}
      data={data}
      apiBasePath={`/api/sites/${site.id}/realtime`}
    />
  );
}
