import { createPglite } from "@revtrail/db/test/pglite";
import { Webhook } from "standardwebhooks";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { recordWebhookOnce, verifyDodoWebhook } from "@/lib/dodo";

describe("Dodo webhook foundation", () => {
  let testDb: Awaited<ReturnType<typeof createPglite>>;

  beforeEach(async () => {
    testDb = await createPglite();
  });

  afterEach(async () => {
    await testDb.close();
  });

  it("verifies and parses a signed Dodo webhook", () => {
    const secret = `whsec_${Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64")}`;
    const webhook = new Webhook(secret);
    const timestamp = new Date();
    const webhookId = "hook_test_123";
    const rawBody = JSON.stringify({
      business_id: "bus_test",
      type: "payment.succeeded",
      timestamp: timestamp.toISOString(),
      data: {
        payload_type: "Payment",
        payment_id: "pay_test_123",
        total_amount: 1299,
        currency: "USD",
        metadata: { site_id: "site_test" },
      },
    });
    const headers = {
      "webhook-id": webhookId,
      "webhook-timestamp": String(Math.floor(timestamp.getTime() / 1000)),
      "webhook-signature": webhook.sign(webhookId, timestamp, rawBody),
    };

    expect(verifyDodoWebhook(rawBody, headers, secret)).toMatchObject({
      type: "payment.succeeded",
      data: { payment_id: "pay_test_123" },
    });
    expect(() =>
      verifyDodoWebhook(
        rawBody,
        { ...headers, "webhook-signature": "v1,invalid-signature" },
        secret,
      ),
    ).toThrow();
  });

  it("records a webhook id only once per provider", async () => {
    await expect(recordWebhookOnce(testDb.db, "dodo", "hook_123")).resolves.toBe(true);
    await expect(recordWebhookOnce(testDb.db, "dodo", "hook_123")).resolves.toBe(false);
    await expect(recordWebhookOnce(testDb.db, "another-provider", "hook_123")).resolves.toBe(true);
  });
});
