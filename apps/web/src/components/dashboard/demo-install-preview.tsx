import { InstallCard } from "@/components/dashboard/install-setup";
import { InstallStatusView } from "@/components/dashboard/live-install-status";

const DEMO_SITE_ID = "site_demo";

/** Read-only install preview for the public demo, with a sample "receiving data" state. */
export function DemoInstallPreview() {
  return (
    <InstallCard
      siteId={DEMO_SITE_ID}
      note="This is a read-only preview of a sample site. It does not change any settings."
      status={
        <InstallStatusView
          hasEvents
          detail="Last event just now on /pricing · 4,153 in the last 24 hours"
        />
      }
    />
  );
}
