import type { createDb } from "@revtrail/db";
import { eq } from "@revtrail/db";
import { sites, subscriptions, user } from "@revtrail/db/schema";
import type { DodoWebhookEvent } from "@/lib/dodo";
import { recordWebhookOnce } from "@/lib/dodo";
import { getPlan, type PlanId } from "@/lib/plans";

type BillingDatabase = ReturnType<typeof createDb>;
type BillingEventType =
  | "subscription.active"
  | "subscription.renewed"
  | "subscription.on_hold"
  | "subscription.cancelled"
  | "subscription.expired"
  | "subscription.plan_changed";

export type BillingWebhookResult = "processed" | "duplicate" | "ignored";

export function planForDodoProduct(productId: string | undefined): PlanId | null {
  if (!productId) return null;
  if (getPlan("starter").dodoProductId === productId) return "starter";
  if (getPlan("growth").dodoProductId === productId) return "growth";
  return null;
}

/** Apply recognized subscription events and their idempotency key in one transaction. */
export async function applyDodoBillingWebhook(
  db: BillingDatabase,
  event: DodoWebhookEvent,
  webhookId: string,
): Promise<BillingWebhookResult> {
  if (!isBillingEvent(event)) return "ignored";

  const data = event.data;
  const metadataUserId = data.metadata?.revtrail_user_id;
  const customerId = data.customer?.customer_id;
  const subscriptionId = data.subscription_id;
  if (typeof subscriptionId !== "string" || !subscriptionId) return "ignored";

  return db.transaction(async (transaction) => {
    const [existingBySubscription] = await transaction
      .select({ userId: subscriptions.userId, plan: subscriptions.plan })
      .from(subscriptions)
      .where(eq(subscriptions.dodoSubscriptionId, subscriptionId))
      .limit(1);

    const userId =
      (typeof metadataUserId === "string" && metadataUserId) || existingBySubscription?.userId;
    if (!userId) return "ignored";

    const [knownUser] = await transaction
      .select({ id: user.id })
      .from(user)
      .where(eq(user.id, userId))
      .limit(1);
    if (!knownUser) return "ignored";

    const productPlan = planForDodoProduct(data.product_id);
    const previousPlan = existingBySubscription?.plan ?? "free";
    let plan: PlanId;
    let status: "active" | "on_hold" | "cancelled" | "expired";
    let cancelAtPeriodEnd = false;

    switch (event.type) {
      case "subscription.active":
      case "subscription.renewed":
      case "subscription.plan_changed":
        if (!productPlan) return "ignored";
        plan = productPlan;
        status = "active";
        cancelAtPeriodEnd = data.cancel_at_next_billing_date;
        break;
      case "subscription.on_hold":
        plan = productPlan ?? previousPlan;
        status = "on_hold";
        cancelAtPeriodEnd = data.cancel_at_next_billing_date;
        break;
      case "subscription.cancelled":
        cancelAtPeriodEnd = data.cancel_at_next_billing_date;
        plan = cancelAtPeriodEnd ? (productPlan ?? previousPlan) : "free";
        status = "cancelled";
        break;
      case "subscription.expired":
        plan = "free";
        status = "expired";
        break;
    }

    const [existingByUser] = await transaction
      .select({ plan: subscriptions.plan })
      .from(subscriptions)
      .where(eq(subscriptions.userId, userId))
      .limit(1);
    const oldLimit = getPlan(existingByUser?.plan ?? "free").eventsPerMonth;
    const newLimit = getPlan(plan).eventsPerMonth;

    const recorded = await recordWebhookOnce(
      transaction as unknown as BillingDatabase,
      "dodo-billing",
      webhookId,
    );
    if (!recorded) return "duplicate";

    const currentPeriodEnd = parseDate(data.next_billing_date);
    await transaction
      .insert(subscriptions)
      .values({
        userId,
        plan,
        status,
        dodoCustomerId: typeof customerId === "string" ? customerId : null,
        dodoSubscriptionId: subscriptionId,
        currentPeriodEnd,
        cancelAtPeriodEnd,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: subscriptions.userId,
        set: {
          plan,
          status,
          dodoCustomerId: typeof customerId === "string" ? customerId : null,
          dodoSubscriptionId: subscriptionId,
          currentPeriodEnd,
          cancelAtPeriodEnd,
          updatedAt: new Date(),
        },
      });

    if (status === "active" && newLimit > oldLimit) {
      await transaction.update(sites).set({ overLimitAt: null }).where(eq(sites.ownerId, userId));
    }

    return "processed";
  });
}

function isBillingEvent(
  event: DodoWebhookEvent,
): event is Extract<DodoWebhookEvent, { type: BillingEventType }> {
  return (
    event.type === "subscription.active" ||
    event.type === "subscription.renewed" ||
    event.type === "subscription.on_hold" ||
    event.type === "subscription.cancelled" ||
    event.type === "subscription.expired" ||
    event.type === "subscription.plan_changed"
  );
}

function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}
