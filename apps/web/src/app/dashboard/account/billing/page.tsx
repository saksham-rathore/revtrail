import { AccountHeading } from "@/components/dashboard/account/account-frame";
import { BillingView } from "@/components/dashboard/billing/billing-view";
import { getDb } from "@/lib/db";
import { getPlan } from "@/lib/plans";
import { BILLING_PLAN_IDS, getBillingOverview } from "@/lib/queries/billing";
import { requireUser } from "@/lib/site-access";

export default async function BillingPage() {
  const user = await requireUser();
  const overview = await getBillingOverview(await getDb(), user.id);
  const plans = BILLING_PLAN_IDS.map((id) => getPlan(id));

  return (
    <>
      <AccountHeading title="Billing and usage">
        Review your plan, monthly event usage, and billing details.
      </AccountHeading>
      <BillingView overview={overview} plans={plans} />
    </>
  );
}
