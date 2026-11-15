import { events } from "@revtrail/db/schema";
import { insertSite, insertUser } from "@revtrail/db/test/fixtures";
import { createPglite } from "@revtrail/db/test/pglite";
import { and, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetDb } = vi.hoisted(() => ({ mockGetDb: vi.fn() }));
vi.mock("@/lib/db", () => ({ getDb: mockGetDb }));

import { POST } from "@/app/api/v1/revenue/route";
import { createApiKey } from "@/lib/api-keys";

describe("POST /api/v1/revenue", () => {
  let testDb: Awaited<ReturnType<typeof createPglite>>;
  let writeKey: string;
  let readKey: string;
  let scopedKey: string;

  beforeEach(async () => {
    vi.clearAllMocks();
    testDb = await createPglite();
    await insertUser(testDb.db, "revenue_api_owner");
    await insertUser(testDb.db, "revenue_api_other");
    await insertSite(testDb.db, { id: "site_api", ownerId: "revenue_api_owner" });
    await insertSite(testDb.db, { id: "site_api_other", ownerId: "revenue_api_owner" });
    await insertSite(testDb.db, { id: "site_api_foreign", ownerId: "revenue_api_other" });
    writeKey = (
      await createApiKey(testDb.db, {
        userId: "revenue_api_owner",
        name: "Write key",
        scope: "write",
      })
    ).key;
    readKey = (
      await createApiKey(testDb.db, {
        userId: "revenue_api_owner",
        name: "Read key",
        scope: "read",
      })
    ).key;
    scopedKey = (
      await createApiKey(testDb.db, {
        userId: "revenue_api_owner",
        name: "Scoped key",
        scope: "write",
        siteIds: ["site_api"],
      })
    ).key;
    mockGetDb.mockResolvedValue(testDb.db);
  });

  afterEach(async () => {
    await testDb.close();
  });

  it("requires a valid bearer API key with write scope and site access", async () => {
    expect((await POST(apiRequest(null, body()))).status).toBe(401);
    expect((await POST(apiRequest("rt_live_invalid", body()))).status).toBe(401);
    expect((await POST(apiRequest(readKey, body()))).status).toBe(403);
    expect((await POST(apiRequest(scopedKey, body({ siteId: "site_api_other" })))).status).toBe(
      403,
    );
    expect((await POST(apiRequest(writeKey, body({ siteId: "site_api_foreign" })))).status).toBe(
      403,
    );
  });

  it("records a revenue event once and accepts a signed refund amount", async () => {
    const payment = await POST(apiRequest(writeKey, body()));
    const duplicate = await POST(apiRequest(writeKey, body()));
    expect(payment.status).toBe(201);
    expect(duplicate.status).toBe(200);
    await expect(payment.json()).resolves.toMatchObject({ received: true, duplicate: false });
    await expect(duplicate.json()).resolves.toMatchObject({ received: true, duplicate: true });

    const refund = await POST(
      apiRequest(
        writeKey,
        body({ paymentId: "refund_1", visitorId: undefined, kind: "refund", amount: 500 }),
      ),
    );
    expect(refund.status).toBe(201);
    const rows = await testDb.db
      .select({
        paymentId: events.paymentId,
        amount: events.revenueAmount,
        visitorId: events.visitorId,
      })
      .from(events)
      .where(and(eq(events.siteId, "site_api"), eq(events.type, "revenue")));
    expect(rows).toHaveLength(2);
    expect(rows).toContainEqual({
      paymentId: "api_payment_1",
      amount: 1_250,
      visitorId: "unattributed",
    });
    expect(rows).toContainEqual({
      paymentId: "refund:refund_1",
      amount: -500,
      visitorId: "unattributed",
    });
  });

  it("rejects malformed currency, amounts, and JSON", async () => {
    expect((await POST(apiRequest(writeKey, body({ currency: "usd" })))).status).toBe(400);
    expect((await POST(apiRequest(writeKey, body({ currency: "ZZZ" })))).status).toBe(400);
    expect((await POST(apiRequest(writeKey, body({ amount: 2.5 })))).status).toBe(400);
    const invalidJson = new Request("https://revtrail.test/api/v1/revenue", {
      method: "POST",
      headers: { authorization: `Bearer ${writeKey}`, "content-type": "application/json" },
      body: "{",
    });
    expect((await POST(invalidJson)).status).toBe(400);
  });
});

function body(overrides: Record<string, unknown> = {}) {
  return {
    siteId: "site_api",
    amount: 1_250,
    currency: "USD",
    paymentId: "api_payment_1",
    ...overrides,
  };
}

function apiRequest(key: string | null, data: Record<string, unknown>) {
  return new Request("https://revtrail.test/api/v1/revenue", {
    method: "POST",
    headers: {
      ...(key ? { authorization: `Bearer ${key}` } : {}),
      "content-type": "application/json",
    },
    body: JSON.stringify(data),
  });
}
