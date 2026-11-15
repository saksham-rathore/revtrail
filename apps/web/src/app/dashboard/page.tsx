import { redirect } from "next/navigation";
import { SiteOnboarding } from "@/components/dashboard/site-onboarding";
import { getDb } from "@/lib/db";
import { listSites } from "@/lib/queries/sites";
import { requireUser } from "@/lib/site-access";

export default async function DashboardPage() {
  const user = await requireUser();
  const sites = await listSites(await getDb(), user.id);
  const newestSite = sites[0];
  if (newestSite) redirect(`/dashboard/${newestSite.id}`);
  return <SiteOnboarding />;
}
