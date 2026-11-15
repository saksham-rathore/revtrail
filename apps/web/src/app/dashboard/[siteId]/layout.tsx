import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getDb } from "@/lib/db";
import { listSites } from "@/lib/queries/sites";
import { requireSite, requireUser } from "@/lib/site-access";

export default async function SiteDashboardLayout({
  children,
  params,
}: Readonly<{ children: React.ReactNode; params: Promise<{ siteId: string }> }>) {
  const { siteId } = await params;
  const [site, user] = await Promise.all([requireSite(siteId), requireUser()]);
  const sites = await listSites(await getDb(), user.id);

  return (
    <DashboardShell
      site={{ id: site.id, name: site.name, domain: site.domain }}
      sites={sites.map(({ id, name, domain }) => ({ id, name, domain }))}
      user={{ name: user.name, email: user.email }}
    >
      {children}
    </DashboardShell>
  );
}
