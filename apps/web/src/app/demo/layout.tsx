import type { Metadata } from "next";
import "@/app/dashboard/dashboard.css";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DemoUnavailable } from "@/components/dashboard/demo-unavailable";
import { getDemoSite } from "@/lib/site-access";

// Demo routes use the database binding available when the Worker handles a request.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live demo",
  description:
    "Explore Revtrail's analytics dashboard with sample data from the Acme Analytics demo site.",
};

export default async function DemoLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const site = await getDemoSite();
  if (!site) return <DemoUnavailable />;

  return (
    <DashboardShell demoMode site={{ id: site.id, name: site.name, domain: site.domain }}>
      {children}
    </DashboardShell>
  );
}
