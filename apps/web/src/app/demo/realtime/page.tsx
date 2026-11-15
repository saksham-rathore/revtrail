import { DemoUnavailable } from "@/components/dashboard/demo-unavailable";
import { RealtimeView } from "@/components/dashboard/realtime/realtime-view";
import { getCachedDemoRealtime } from "@/lib/demo-data";
import { getDemoSite } from "@/lib/site-access";

export default async function DemoRealtimePage() {
  const site = await getDemoSite();
  if (!site) return <DemoUnavailable />;

  const initialData = await getCachedDemoRealtime(site);
  return (
    <RealtimeView
      site={{ id: site.id, name: site.name, domain: site.domain, timezone: site.timezone }}
      initialData={initialData}
      apiBasePath="/api/demo/realtime"
      routeBasePath="/demo"
    />
  );
}
