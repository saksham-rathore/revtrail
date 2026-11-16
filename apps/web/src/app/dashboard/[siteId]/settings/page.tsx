import { DeleteSiteForm } from "@/components/dashboard/delete-site-form";
import { InstallSetup } from "@/components/dashboard/install-setup";
import { PaymentsSettings } from "@/components/dashboard/revenue/payments-settings";
import { SiteDetailsForm } from "@/components/dashboard/site-details-form";
import { AnchorNav, SettingsStack, ToastProvider } from "@/components/dashboard/ui";
import { requireSite } from "@/lib/site-access";
import styles from "./settings-layout.module.css";

const settingsNavItems = [
  { id: "install", label: "Install" },
  { id: "payments", label: "Payments" },
  { id: "details", label: "Site details" },
  { id: "danger", label: "Danger zone" },
];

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
    <ToastProvider>
      <div className={styles.layout}>
        <AnchorNav label="Settings sections" items={settingsNavItems} />
        <SettingsStack>
          <InstallSetup site={site} welcome={query.welcome === "1"} />
          <PaymentsSettings site={site} />
          <SiteDetailsForm site={site} />
          <DeleteSiteForm site={site} />
        </SettingsStack>
      </div>
    </ToastProvider>
  );
}
