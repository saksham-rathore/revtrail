import type DodoPayments from "dodopayments";
import { describe, expect, it, vi } from "vitest";
import { createBillingPortalSession } from "@/lib/billing/portal";

describe("Dodo billing portal", () => {
  it("creates a portal session that returns to account billing", async () => {
    const create = vi.fn(async () => ({ link: "https://customer.dodopayments.com/portal_test" }));
    const client = {
      customers: { customerPortal: { create } },
    } as unknown as Pick<DodoPayments, "customers">;

    await expect(
      createBillingPortalSession(client, {
        customerId: "cus_test",
        appUrl: "https://revtrail.example",
      }),
    ).resolves.toBe("https://customer.dodopayments.com/portal_test");

    expect(create).toHaveBeenCalledWith("cus_test", {
      return_url: "https://revtrail.example/dashboard/account/billing",
      send_email: false,
    });
  });
});
