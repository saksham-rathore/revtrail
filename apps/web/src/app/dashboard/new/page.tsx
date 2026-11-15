import { SiteOnboarding } from "@/components/dashboard/site-onboarding";
import { requireUser } from "@/lib/site-access";

export default async function NewSitePage() {
  await requireUser();
  return <SiteOnboarding isAdditional />;
}
