import type { createDb } from "@revtrail/db";
import { type SubscriptionPlan, subscriptions } from "@revtrail/db/schema";
import { eq } from "drizzle-orm";

type RevtrailDb = ReturnType<typeof createDb>;

export type PlanId = SubscriptionPlan;

export type PlanConfig = {
  id: PlanId;
  name: string;
  monthlyPriceUsd: number;
  eventsPerMonth: number;
  siteLimit: number;
  dodoProductId?: string;
};

const planDefinitions: Record<PlanId, Omit<PlanConfig, "dodoProductId">> = {
  free: {
    id: "free",
    name: "Free",
    monthlyPriceUsd: 0,
    eventsPerMonth: 10_000,
    siteLimit: 1,
  },
  starter: {
    id: "starter",
    name: "Starter",
    monthlyPriceUsd: 9,
    eventsPerMonth: 100_000,
    siteLimit: 5,
  },
  growth: {
    id: "growth",
    name: "Growth",
    monthlyPriceUsd: 19,
    eventsPerMonth: 1_000_000,
    siteLimit: 10,
  },
};

export function getPlanCatalog(): PlanConfig[] {
  return (Object.keys(planDefinitions) as PlanId[]).map((id) => getPlan(id));
}

export function getPlan(id: PlanId | string | null | undefined): PlanConfig {
  const planId: PlanId = id === "starter" || id === "growth" ? id : "free";
  const definition = planDefinitions[planId];
  const productId =
    planId === "starter"
      ? process.env.DODO_PRODUCT_STARTER
      : planId === "growth"
        ? process.env.DODO_PRODUCT_GROWTH
        : undefined;

  return { ...definition, ...(productId ? { dodoProductId: productId } : {}) };
}

export async function planForUser(db: RevtrailDb, userId: string): Promise<PlanConfig> {
  const [subscription] = await db
    .select({ plan: subscriptions.plan })
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .limit(1);

  return getPlan(subscription?.plan ?? "free");
}
