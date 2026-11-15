import type DodoPayments from "dodopayments";
import { afterEach, describe, expect, it, vi } from "vitest";
import { changeDodoPlan } from "@/lib/billing/change-plan";

describe("Dodo subscription plan changes", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("schedules a lower paid plan for the next billing date", async () => {
    vi.stubEnv("DODO_PRODUCT_STARTER", "pdt_starter_test");
    const changePlan = vi.fn(async () => ({}));
    const update = vi.fn(async () => ({}));
    const client = { subscriptions: { changePlan, update } } as unknown as Pick<
      DodoPayments,
      "subscriptions"
    >;

    await expect(
      changeDodoPlan(client, {
        subscriptionId: "sub_test",
        currentPlan: "growth",
        targetPlan: "starter",
        appUrl: "https://revtrail.example",
      }),
    ).resolves.toBeNull();
    expect(changePlan).toHaveBeenCalledWith("sub_test", {
      product_id: "pdt_starter_test",
      quantity: 1,
      effective_at: "next_billing_date",
      proration_billing_mode: "do_not_bill",
    });
    expect(update).not.toHaveBeenCalled();
  });

  it("schedules Free by cancelling at the end of the billing period", async () => {
    const update = vi.fn(async () => ({}));
    const changePlan = vi.fn(async () => ({}));
    const client = { subscriptions: { changePlan, update } } as unknown as Pick<
      DodoPayments,
      "subscriptions"
    >;

    await changeDodoPlan(client, {
      subscriptionId: "sub_test",
      currentPlan: "starter",
      targetPlan: "free",
      appUrl: "https://revtrail.example",
    });

    expect(update).toHaveBeenCalledWith("sub_test", {
      status: "cancelled",
      cancel_at_next_billing_date: true,
    });
    expect(changePlan).not.toHaveBeenCalled();
  });
});
