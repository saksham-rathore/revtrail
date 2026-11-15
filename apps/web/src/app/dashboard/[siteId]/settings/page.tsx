import { DeleteSiteForm } from "@/components/dashboard/delete-site-form";
import { InstallSetup } from "@/components/dashboard/install-setup";
import { PaymentsSettings } from "@/components/dashboard/revenue/payments-settings";
import { SiteDetailsForm } from "@/components/dashboard/site-details-form";
import { requireSite } from "@/lib/site-access";

export default async function SettingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ siteId: string }>;
  searchParams: Promise<{ welcome?: string }>;
}) {
  const [{ siteId }, query] = await Promise.all([params, searchParams]);
  const site = await requireSite(siteId);
  return (
    <div className="settings-layout">
      <InstallSetup site={site} welcome={query.welcome === "1"} />
      <PaymentsSettings site={site} />
      <section className="dashboard-card settings-section">
        <div className="settings-section-header">
          <h2>Site details</h2>
          <p>Update the name and reporting timezone used in your dashboard.</p>
        </div>
        <SiteDetailsForm site={site} />
      </section>
      <section className="dashboard-card settings-section settings-danger">
        <div className="settings-section-header">
          <h2>Delete site</h2>
          <p>Delete this site and its analytics data. This action can’t be undone.</p>
        </div>
        <DeleteSiteForm site={site} />
      </section>
    </div>
  );
}
