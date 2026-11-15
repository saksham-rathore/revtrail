import { eq } from "@revtrail/db";
import { sites, subscriptions } from "@revtrail/db/schema";
import { insertSite, insertUser } from "@revtrail/db/test/fixtures";
import { createPglite } from "@revtrail/db/test/pglite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyDodoBillingWebhook } from "@/lib/billing/webhooks";
import type { DodoWebhookEvent } from "@/lib/dodo";

type SubscriptionEventType =
  | "subscription.active"
  | "subscription.renewed"
  | "subscription.on_hold"
  | "subscription.cancelled"
  | "subscription.expired"
  | "subscription.plan_changed";

function billingEvent(
  type: SubscriptionEventType,
  overrides: Record<string, unknown> = {},
): DodoWebhookEvent {
  return {
    business_id: "biz_test",
    timestamp: "2026-11-15T12:00:00.000Z",
    type,
    data: {
      payload_type: "Subscription",
      addons: [],
      billing: { country: "US" },
      billing_mode: "normal",
      brand_id: "brand_test",
      cancel_at_next_billing_date: false,
      created_at: "2026-11-01T00:00:00.000Z",
      credit_entitlement_cart: [],
      currency: "USD",
      customer: {
        customer_id: "cus_test",
        email: "owner@example.test",
        name: "Billing Owner",
      },
      has_payment_method: true,
      metadata: { revtrail_user_id: "billing_owner" },
      meter_credit_entitlement_cart: [],
      meters: [],
      next_billing_date: "2026-12-01T00:00:00.000Z",
      on_demand: false,
      payment_frequency_count: 1,
      payment_frequency_interval: "Month",
      previous_billing_date: "2026-11-01T00:00:00.000Z",
      product_id: "pdt_starter_test",
      quantity: 1,
      recurring_pre_tax_amount: 900,
      status: "active",
      subscription_id: "sub_test",
      subscription_period_count: 1,
      subscription_period_interval: "Month",
      tax_inclusive: false,
      trial_period_days: 0,
      ...overrides,
    },
  } as unknown as DodoWebhookEvent;
}

describe("Dodo billing subscription webhooks", () => {
  let testDb: Awaited<ReturnType<typeof createPglite>>;

  beforeEach(async () => {
    vi.stubEnv("DODO_PRODUCT_STARTER", "pdt_starter_test");
    vi.stubEnv("DODO_PRODUCT_GROWTH", "pdt_growth_test");
    testDb = await createPglite();
    await insertUser(testDb.db, "billing_owner");
    await insertSite(testDb.db, { id: "billing_site", ownerId: "billing_owner" });
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await testDb.close();
  });

  it("upserts active, renewed, on-hold, cancelled, plan-changed, and expired events", async () => {
    const { db } = testDb;
    await db.update(sites).set({ overLimitAt: new Date("2026-11-10T00:00:00.000Z") });

    expect(
      await applyDodoBillingWebhook(db, billingEvent("subscription.active"), "evt_active"),
    ).toBe("processed");
    let [subscription] = await db.select().from(subscriptions);
    expect(subscription).toMatchObject({
      userId: "billing_owner",
      plan: "starter",
      status: "active",
      dodoCustomerId: "cus_test",
      dodoSubscriptionId: "sub_test",
      cancelAtPeriodEnd: false,
    });
    expect(subscription?.currentPeriodEnd?.toISOString()).toBe("2026-12-01T00:00:00.000Z");

    expect(
      await applyDodoBillingWebhook(
        db,
        billingEvent("subscription.renewed", {
          product_id: "pdt_growth_test",
          next_billing_date: "2027-01-01T00:00:00.000Z",
        }),
        "evt_renewed",
      ),
    ).toBe("processed");
    [subscription] = await db.select().from(subscriptions);
    expect(subscription).toMatchObject({ plan: "growth", status: "active" });
    const [upgradedSite] = await db.select().from(sites).where(eq(sites.id, "billing_site"));
    expect(upgradedSite?.overLimitAt).toBeNull();

    await applyDodoBillingWebhook(
      db,
      billingEvent("subscription.on_hold", { product_id: "pdt_growth_test" }),
      "evt_on_hold",
    );
    [subscription] = await db.select().from(subscriptions);
    expect(subscription).toMatchObject({ plan: "growth", status: "on_hold" });

    await applyDodoBillingWebhook(
      db,
      billingEvent("subscription.cancelled", {
        product_id: "pdt_growth_test",
        cancel_at_next_billing_date: true,
      }),
      "evt_cancelled",
    );
    [subscription] = await db.select().from(subscriptions);
    expect(subscription).toMatchObject({
      plan: "growth",
      status: "cancelled",
      cancelAtPeriodEnd: true,
    });

    await applyDodoBillingWebhook(
      db,
      billingEvent("subscription.plan_changed", { product_id: "pdt_starter_test" }),
      "evt_plan_changed",
    );
    [subscription] = await db.select().from(subscriptions);
    expect(subscription).toMatchObject({ plan: "starter", status: "active" });

    await applyDodoBillingWebhook(
      db,
      billingEvent("subscription.expired", { product_id: "pdt_starter_test" }),
      "evt_expired",
    );
    [subscription] = await db.select().from(subscriptions);
    expect(subscription).toMatchObject({
      plan: "free",
      status: "expired",
      cancelAtPeriodEnd: false,
    });
  });

  it("ignores duplicate deliveries without applying their changed payload", async () => {
    const { db } = testDb;
    await applyDodoBillingWebhook(db, billingEvent("subscription.active"), "evt_retry");

    const retryResult = await applyDodoBillingWebhook(
      db,
      billingEvent("subscription.renewed", { product_id: "pdt_growth_test" }),
      "evt_retry",
    );

    expect(retryResult).toBe("duplicate");
    const [subscription] = await db.select().from(subscriptions);
    expect(subscription?.plan).toBe("starter");
  });
});
