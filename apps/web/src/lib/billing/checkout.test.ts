import type DodoPayments from "dodopayments";
import type { CheckoutSessionCreateParams } from "dodopayments/resources/checkout-sessions";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createBillingCheckout } from "@/lib/billing/checkout";

describe("billing checkout", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("creates the selected Dodo product checkout with customer and Revtrail metadata", async () => {
    vi.stubEnv("DODO_PRODUCT_STARTER", "pdt_starter_test");
    const create = vi.fn(async (_request: CheckoutSessionCreateParams) => ({
      session_id: "session_test",
      checkout_url: "https://checkout.dodopayments.com/session_test",
    }));
    const client = { checkoutSessions: { create } } as unknown as Pick<
      DodoPayments,
      "checkoutSessions"
    >;

    await expect(
      createBillingCheckout(client, {
        plan: "starter",
        userId: "user_123",
        email: "person@example.test",
        name: "Person Name",
        appUrl: "https://revtrail.example",
      }),
    ).resolves.toBe("https://checkout.dodopayments.com/session_test");

    expect(create).toHaveBeenCalledWith({
      product_cart: [{ product_id: "pdt_starter_test", quantity: 1 }],
      customer: { email: "person@example.test", name: "Person Name" },
      metadata: { revtrail_user_id: "user_123" },
      return_url: "https://revtrail.example/dashboard/account/billing?checkout=complete",
      cancel_url: "https://revtrail.example/dashboard/account/billing?checkout=cancelled",
    });
  });
});
