import type DodoPayments from "dodopayments";
import type { CheckoutSessionCreateParams } from "dodopayments/resources/checkout-sessions";
import { getPlan, type PlanId } from "@/lib/plans";

type CheckoutSdk = Pick<DodoPayments, "checkoutSessions">;

export async function createBillingCheckout(
  client: CheckoutSdk,
  input: { plan: PlanId; userId: string; email: string; name: string; appUrl: string },
): Promise<string> {
  const plan = getPlan(input.plan);
  if (plan.id === "free" || !plan.dodoProductId) {
    throw new Error("That paid plan is not configured for checkout.");
  }

  const billingUrl = new URL("/dashboard/account/billing", input.appUrl).toString();
  const request: CheckoutSessionCreateParams = {
    product_cart: [{ product_id: plan.dodoProductId, quantity: 1 }],
    customer: { email: input.email, name: input.name },
    metadata: { revtrail_user_id: input.userId },
    return_url: `${billingUrl}?checkout=complete`,
    cancel_url: `${billingUrl}?checkout=cancelled`,
  };
  const session = await client.checkoutSessions.create(request);
  if (!session.checkout_url) throw new Error("Dodo did not return a checkout URL.");
  return session.checkout_url;
}
