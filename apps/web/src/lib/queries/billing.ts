import { eq, sql } from "@revtrail/db";
import { sites, subscriptions, usageMonthly } from "@revtrail/db/schema";
import type { PlanId } from "@/lib/plans";
import { type getPlan, planForUser } from "@/lib/plans";

type BillingDatabase = Awaited<ReturnType<typeof import("@/lib/db").getDb>>;

export type BillingOverview = {
  month: string;
  plan: ReturnType<typeof getPlan>;
  subscription: {
    status: "active" | "on_hold" | "cancelled" | "expired" | "pending";
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
    dodoCustomerId: string | null;
    dodoSubscriptionId: string | null;
  } | null;
  events: number;
  overLimit: boolean;
  sites: Array<{ id: string; name: string; domain: string; events: number }>;
};

/** Read a tenant's billing data and UTC-month usage using the supplied database. */
export async function getBillingOverview(
  db: BillingDatabase,
  userId: string,
  now = new Date(),
): Promise<BillingOverview> {
  const month = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const [plan, [subscription], usageRows, [total]] = await Promise.all([
    planForUser(db, userId),
    db
      .select({
        status: subscriptions.status,
        currentPeriodEnd: subscriptions.currentPeriodEnd,
        cancelAtPeriodEnd: subscriptions.cancelAtPeriodEnd,
        dodoCustomerId: subscriptions.dodoCustomerId,
        dodoSubscriptionId: subscriptions.dodoSubscriptionId,
      })
      .from(subscriptions)
      .where(eq(subscriptions.userId, userId))
      .limit(1),
    db
      .select({
        id: sites.id,
        name: sites.name,
        domain: sites.domain,
        events: sql<number>`coalesce(${usageMonthly.events}, 0)::bigint`,
        overLimitAt: sites.overLimitAt,
      })
      .from(sites)
      .leftJoin(
        usageMonthly,
        sql`${usageMonthly.siteId} = ${sites.id} and ${usageMonthly.month} = ${month}`,
      )
      .where(eq(sites.ownerId, userId)),
    db
      .select({ events: sql<number>`coalesce(sum(${usageMonthly.events}), 0)::bigint` })
      .from(sites)
      .leftJoin(
        usageMonthly,
        sql`${usageMonthly.siteId} = ${sites.id} and ${usageMonthly.month} = ${month}`,
      )
      .where(eq(sites.ownerId, userId)),
  ]);

  const currentMonth = (date: Date | null) =>
    date !== null &&
    date.getUTCFullYear() === now.getUTCFullYear() &&
    date.getUTCMonth() === now.getUTCMonth();

  return {
    month,
    plan,
    subscription: subscription
      ? {
          ...subscription,
          currentPeriodEnd: subscription.currentPeriodEnd?.toISOString() ?? null,
        }
      : null,
    events: Number(total?.events ?? 0),
    overLimit: usageRows.some(({ overLimitAt }) => currentMonth(overLimitAt)),
    sites: usageRows.map(({ id, name, domain, events }) => ({
      id,
      name,
      domain,
      events: Number(events),
    })),
  };
}

export const BILLING_PLAN_IDS: readonly PlanId[] = ["free", "starter", "growth"];
