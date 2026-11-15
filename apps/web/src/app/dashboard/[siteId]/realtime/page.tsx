import { RealtimeView } from "@/components/dashboard/realtime/realtime-view";
import { getDb } from "@/lib/db";
import { getRealtimeSnapshot } from "@/lib/queries/realtime";
import { requireSite } from "@/lib/site-access";

export default async function RealtimePage({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const site = await requireSite(siteId);
  const initialData = await getRealtimeSnapshot(
    await getDb(),
    site.id,
    site.createdAt,
    site.timezone,
  );

  return (
    <RealtimeView
      site={{ id: site.id, name: site.name, domain: site.domain, timezone: site.timezone }}
      initialData={initialData}
      apiBasePath={`/api/sites/${site.id}/realtime`}
    />
  );
}
