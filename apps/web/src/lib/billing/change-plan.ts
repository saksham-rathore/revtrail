import type DodoPayments from "dodopayments";
import { getPlan, type PlanId } from "@/lib/plans";

type ChangePlanSdk = Pick<DodoPayments, "subscriptions">;

export async function changeDodoPlan(
  client: ChangePlanSdk,
  input: { subscriptionId: string; currentPlan: PlanId; targetPlan: PlanId; appUrl: string },
): Promise<string | null> {
  if (input.targetPlan === "free") {
    await client.subscriptions.update(input.subscriptionId, {
      status: "cancelled",
      cancel_at_next_billing_date: true,
    });
    return null;
  }

  const plan = getPlan(input.targetPlan);
  if (!plan.dodoProductId) throw new Error("That plan is not configured for billing.");
  const current = getPlan(input.currentPlan);
  const isDowngrade = plan.eventsPerMonth < current.eventsPerMonth;
  const response = await client.subscriptions.changePlan(input.subscriptionId, {
    product_id: plan.dodoProductId,
    quantity: 1,
    effective_at: isDowngrade ? "next_billing_date" : "immediately",
    proration_billing_mode: isDowngrade ? "do_not_bill" : "prorated_immediately",
    ...(isDowngrade
      ? {}
      : {
          collect_via_payment_link: true,
          on_payment_failure: "prevent_change" as const,
          return_url: new URL("/dashboard/account/billing?plan=updated", input.appUrl).toString(),
        }),
  });
  return response.payment_link ?? null;
}
