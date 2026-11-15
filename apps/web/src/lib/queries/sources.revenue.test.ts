import { insertEvent, insertSession, insertSite, insertUser } from "@revtrail/db/test/fixtures";
import { createPglite } from "@revtrail/db/test/pglite";
import { afterEach, describe, expect, it } from "vitest";
import type { DateRange } from "@/lib/date-range";
import { getSourceReport } from "@/lib/queries/sources";

const range: DateRange = {
  from: new Date("2026-11-09T00:00:00.000Z"),
  to: new Date("2026-11-16T00:00:00.000Z"),
  prevFrom: new Date("2026-11-02T00:00:00.000Z"),
  prevTo: new Date("2026-11-09T00:00:00.000Z"),
  label: "Last 7 days",
  bucket: "day",
};

describe("source revenue aggregates", () => {
  let testDb: Awaited<ReturnType<typeof createPglite>> | undefined;

  afterEach(async () => {
    await testDb?.close();
    testDb = undefined;
  });

  it("adds net revenue and paying customers to each source in the dominant currency", async () => {
    testDb = await createPglite();
    const { db } = testDb;
    await insertUser(db, "source_revenue_owner");
    await insertSite(db, { id: "site_source_revenue", ownerId: "source_revenue_owner" });
    await insertSite(db, { id: "site_source_other", ownerId: "source_revenue_owner" });
    await insertSession(db, {
      siteId: "site_source_revenue",
      sessionId: "paid_source_session",
      visitorId: "buyer",
      startedAt: new Date("2026-11-10T09:00:00.000Z"),
      lastSeen: new Date("2026-11-10T09:10:00.000Z"),
      pageviews: 2,
      referrerHost: "linkedin.com",
      utmSource: "linkedin-ads",
      utmMedium: "cpc",
    });
    await insertEvent(db, {
      eventId: crypto.randomUUID(),
      siteId: "site_source_revenue",
      sessionId: "paid_source_session",
      visitorId: "buyer",
      ts: new Date("2026-11-10T09:20:00.000Z"),
      type: "revenue",
      path: "/pricing",
      revenueAmount: 1_200,
      currency: "USD",
      paymentId: "source-pay",
    });
    await insertEvent(db, {
      eventId: crypto.randomUUID(),
      siteId: "site_source_revenue",
      sessionId: "paid_source_session",
      visitorId: "buyer",
      ts: new Date("2026-11-10T10:00:00.000Z"),
      type: "revenue",
      path: "/pricing",
      revenueAmount: -200,
      currency: "USD",
      paymentId: "refund:source-refund",
    });
    await insertSession(db, {
      siteId: "site_source_other",
      sessionId: "other_source_session",
      visitorId: "other_buyer",
      startedAt: new Date("2026-11-10T09:00:00.000Z"),
      utmMedium: "cpc",
    });
    await insertEvent(db, {
      eventId: crypto.randomUUID(),
      siteId: "site_source_other",
      sessionId: "other_source_session",
      visitorId: "other_buyer",
      ts: new Date("2026-11-10T09:20:00.000Z"),
      type: "revenue",
      path: "/other",
      revenueAmount: 50_000,
      currency: "USD",
      paymentId: "other-source-pay",
    });

    const report = await getSourceReport(db, "site_source_revenue", range, { kind: "channels" });
    expect(report.revenueCurrency).toBe("USD");
    expect(report.items).toContainEqual(
      expect.objectContaining({
        key: "Paid",
        revenue: 1_000,
        payingCustomers: 1,
      }),
    );
  });
});
