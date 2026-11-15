import { events, siteIntegrations, visitors, webhookDeliveries } from "@revtrail/db/schema";
import { insertSession, insertSite, insertUser, insertVisitor } from "@revtrail/db/test/fixtures";
import { createPglite } from "@revtrail/db/test/pglite";
import { and, eq } from "drizzle-orm";
import { Webhook } from "standardwebhooks";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetDb } = vi.hoisted(() => ({ mockGetDb: vi.fn() }));
vi.mock("@/lib/db", () => ({ getDb: mockGetDb }));

import { POST } from "@/app/api/webhooks/dodo/[siteId]/route";
import { saveDodoWebhookSecret } from "@/lib/revenue/integrations";

const SITE_ID = "site_dodo";
const secret = `whsec_${Buffer.from(new Uint8Array(32).fill(41)).toString("base64")}`;

describe("POST /api/webhooks/dodo/[siteId]", () => {
  let testDb: Awaited<ReturnType<typeof createPglite>>;
  let previousEncryptionKey: string | undefined;

  beforeEach(async () => {
    vi.clearAllMocks();
    previousEncryptionKey = process.env.INTEGRATIONS_ENCRYPTION_KEY;
    process.env.INTEGRATIONS_ENCRYPTION_KEY = Buffer.from(new Uint8Array(32).fill(12)).toString(
      "base64",
    );
    testDb = await createPglite();
    await insertUser(testDb.db, "dodo_owner");
    await insertSite(testDb.db, {
      id: SITE_ID,
      ownerId: "dodo_owner",
      domain: "payments.example.test",
    });
    await saveDodoWebhookSecret(testDb.db, SITE_ID, secret);
    mockGetDb.mockResolvedValue(testDb.db);
  });

  afterEach(async () => {
    await testDb.close();
    if (previousEncryptionKey === undefined) delete process.env.INTEGRATIONS_ENCRYPTION_KEY;
    else process.env.INTEGRATIONS_ENCRYPTION_KEY = previousEncryptionKey;
  });

  it("rejects an invalid signature", async () => {
    const wrongSecret = `whsec_${Buffer.from(new Uint8Array(32).fill(42)).toString("base64")}`;
    const { request } = signedRequest(
      "payment.succeeded",
      paymentData(),
      "hook_invalid",
      wrongSecret,
    );
    const response = await POST(request, routeContext());

    expect(response.status).toBe(401);
    expect(await testDb.db.select().from(events)).toHaveLength(0);
  });

  it("records a payment against the latest session and ignores a webhook retry", async () => {
    await insertVisitor(testDb.db, { siteId: SITE_ID, visitorId: "visitor_paid" });
    await insertSession(testDb.db, {
      siteId: SITE_ID,
      sessionId: "session_earlier",
      visitorId: "visitor_paid",
      startedAt: new Date("2026-11-10T08:00:00.000Z"),
      entryPath: "/old",
    });
    await insertSession(testDb.db, {
      siteId: SITE_ID,
      sessionId: "session_latest",
      visitorId: "visitor_paid",
      startedAt: new Date("2026-11-10T09:00:00.000Z"),
      entryPath: "/pricing",
    });

    const body = paymentData();
    const first = await POST(
      signedRequest("payment.succeeded", body, "hook_payment").request,
      routeContext(),
    );
    const retry = await POST(
      signedRequest("payment.succeeded", body, "hook_payment").request,
      routeContext(),
    );

    expect(first.status).toBe(200);
    expect(retry.status).toBe(200);
    await expect(retry.json()).resolves.toMatchObject({ duplicate: true });
    const [revenue] = await testDb.db.select().from(events).where(eq(events.type, "revenue"));
    expect(revenue).toMatchObject({
      siteId: SITE_ID,
      visitorId: "visitor_paid",
      sessionId: "session_latest",
      path: "/pricing",
      revenueAmount: 1_299,
      currency: "USD",
      paymentId: "pay_dodo_1",
    });
    const [visitor] = await testDb.db
      .select({ userId: visitors.userId })
      .from(visitors)
      .where(and(eq(visitors.siteId, SITE_ID), eq(visitors.visitorId, "visitor_paid")));
    expect(visitor?.userId).toBe("customer@example.test");
    expect(await testDb.db.select().from(webhookDeliveries)).toHaveLength(1);
    const [integration] = await testDb.db
      .select({ status: siteIntegrations.status })
      .from(siteIntegrations)
      .where(eq(siteIntegrations.siteId, SITE_ID));
    expect(integration?.status).toBe("active");
  });

  it("records refunds as negative rows linked to the original visitor and session", async () => {
    await insertVisitor(testDb.db, { siteId: SITE_ID, visitorId: "visitor_paid" });
    await insertSession(testDb.db, {
      siteId: SITE_ID,
      sessionId: "session_payment",
      visitorId: "visitor_paid",
      startedAt: new Date("2026-11-10T09:00:00.000Z"),
      entryPath: "/pricing",
    });
    await POST(
      signedRequest("payment.succeeded", paymentData(), "hook_original").request,
      routeContext(),
    );
    const refundBody = {
      payload_type: "Refund",
      refund_id: "ref_dodo_1",
      payment_id: "pay_dodo_1",
      amount: 499,
      currency: "USD",
      created_at: "2026-11-10T10:00:00.000Z",
      customer: { customer_id: "cus_123", email: "customer@example.test" },
    };
    const response = await POST(
      signedRequest("refund.succeeded", refundBody, "hook_refund").request,
      routeContext(),
    );

    expect(response.status).toBe(200);
    const [refund] = await testDb.db
      .select()
      .from(events)
      .where(eq(events.paymentId, "refund:ref_dodo_1"));
    expect(refund).toMatchObject({
      visitorId: "visitor_paid",
      sessionId: "session_payment",
      revenueAmount: -499,
      currency: "USD",
    });
  });

  it("uses the remaining payment amount when a full refund omits amount and currency", async () => {
    await insertVisitor(testDb.db, { siteId: SITE_ID, visitorId: "visitor_paid" });
    await insertSession(testDb.db, {
      siteId: SITE_ID,
      sessionId: "session_payment",
      visitorId: "visitor_paid",
      startedAt: new Date("2026-11-10T09:00:00.000Z"),
    });
    await POST(
      signedRequest("payment.succeeded", paymentData(), "hook_fallback_payment").request,
      routeContext(),
    );
    await POST(
      signedRequest(
        "refund.succeeded",
        {
          payload_type: "Refund",
          refund_id: "ref_partial",
          payment_id: "pay_dodo_1",
          amount: 300,
          currency: "USD",
          is_partial: true,
          created_at: "2026-11-10T09:45:00.000Z",
        },
        "hook_partial_refund",
      ).request,
      routeContext(),
    );
    const fullRefund = await POST(
      signedRequest(
        "refund.succeeded",
        {
          payload_type: "Refund",
          refund_id: "ref_full",
          payment_id: "pay_dodo_1",
          is_partial: false,
          created_at: "2026-11-10T10:00:00.000Z",
        },
        "hook_full_refund",
      ).request,
      routeContext(),
    );

    expect(fullRefund.status).toBe(200);
    const [refund] = await testDb.db
      .select()
      .from(events)
      .where(eq(events.paymentId, "refund:ref_full"));
    expect(refund).toMatchObject({ revenueAmount: -999, currency: "USD" });
  });

  it("relinks a refund if its webhook arrives before the original payment", async () => {
    await insertVisitor(testDb.db, { siteId: SITE_ID, visitorId: "visitor_paid" });
    await insertSession(testDb.db, {
      siteId: SITE_ID,
      sessionId: "session_payment",
      visitorId: "visitor_paid",
      startedAt: new Date("2026-11-10T09:00:00.000Z"),
      entryPath: "/pricing",
    });
    await POST(
      signedRequest(
        "refund.succeeded",
        {
          payload_type: "Refund",
          refund_id: "ref_before_payment",
          payment_id: "pay_dodo_1",
          amount: 499,
          currency: "USD",
          is_partial: true,
          created_at: "2026-11-10T10:00:00.000Z",
        },
        "hook_refund_first",
      ).request,
      routeContext(),
    );
    await POST(
      signedRequest("payment.succeeded", paymentData(), "hook_payment_after_refund").request,
      routeContext(),
    );

    const [refund] = await testDb.db
      .select()
      .from(events)
      .where(eq(events.paymentId, "refund:ref_before_payment"));
    expect(refund).toMatchObject({
      visitorId: "visitor_paid",
      sessionId: "session_payment",
      path: "/pricing",
      revenueAmount: -499,
    });
  });

  it("stores payments without a matching visitor session as unattributed and acknowledges unknown events", async () => {
    const payment = { ...paymentData(), metadata: {} };
    const response = await POST(
      signedRequest("payment.succeeded", payment, "hook_unattributed").request,
      routeContext(),
    );
    const [unattributed] = await testDb.db
      .select()
      .from(events)
      .where(eq(events.paymentId, "pay_dodo_1"));
    expect(response.status).toBe(200);
    expect(unattributed).toMatchObject({ visitorId: "unattributed", sessionId: "unattributed" });

    const unknown = await POST(
      signedRequest(
        "customer.created",
        { payload_type: "Customer", customer_id: "cus_1" },
        "hook_unknown",
      ).request,
      routeContext(),
    );
    expect(unknown.status).toBe(200);
    await expect(unknown.json()).resolves.toMatchObject({ received: true, ignored: true });
  });
});

function paymentData() {
  return {
    payload_type: "Payment",
    payment_id: "pay_dodo_1",
    total_amount: 1_299,
    currency: "USD",
    created_at: "2026-11-10T09:30:00.000Z",
    metadata: { revtrail_vid: "visitor_paid" },
    customer: { customer_id: "cus_123", email: "customer@example.test", name: "Customer" },
  };
}

function signedRequest(type: string, data: object, webhookId: string, signingSecret = secret) {
  const now = new Date();
  const rawBody = JSON.stringify({
    business_id: "bus_test",
    type,
    timestamp: now.toISOString(),
    data,
  });
  const webhook = new Webhook(signingSecret);
  const request = new Request(`https://revtrail.test/api/webhooks/dodo/${SITE_ID}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "webhook-id": webhookId,
      "webhook-timestamp": String(Math.floor(now.getTime() / 1_000)),
      "webhook-signature": webhook.sign(webhookId, now, rawBody),
    },
    body: rawBody,
  });
  return { request, rawBody };
}

function routeContext() {
  return { params: Promise.resolve({ siteId: SITE_ID }) };
}
