import {
  insertEvent,
  insertSession,
  insertSite,
  insertUser,
  insertVisitor,
} from "@revtrail/db/test/fixtures";
import { createPglite } from "@revtrail/db/test/pglite";
import { afterEach, describe, expect, it } from "vitest";
import type { DateRange } from "@/lib/date-range";
import { getRevenueDashboardData } from "@/lib/queries/revenue";

const range: DateRange = {
  from: new Date("2026-11-09T00:00:00.000Z"),
  to: new Date("2026-11-16T00:00:00.000Z"),
  prevFrom: new Date("2026-11-02T00:00:00.000Z"),
  prevTo: new Date("2026-11-09T00:00:00.000Z"),
  label: "Last 7 days",
  bucket: "day",
};

describe("revenue dashboard queries", () => {
  let testDb: Awaited<ReturnType<typeof createPglite>> | undefined;

  afterEach(async () => {
    await testDb?.close();
    testDb = undefined;
  });

  it("aggregates net revenue, payers, conversion, sources, and landing pages with tenant and touch isolation", async () => {
    testDb = await createPglite();
    const { db } = testDb;
    await insertUser(db, "revenue_owner");
    await insertSite(db, { id: "site_revenue", ownerId: "revenue_owner", timezone: "UTC" });
    await insertSite(db, { id: "site_other", ownerId: "revenue_owner", timezone: "UTC" });

    await insertVisitor(db, {
      siteId: "site_revenue",
      visitorId: "buyer_1",
      firstReferrerHost: "www.google.com",
      firstUtmSource: "google",
      firstUtmMedium: "organic",
    });
    await insertVisitor(db, {
      siteId: "site_revenue",
      visitorId: "buyer_2",
      firstReferrerHost: "newsletter.example",
      firstUtmSource: "mailing-list",
      firstUtmMedium: "email",
    });

    const sessions = [
      {
        sessionId: "buyer_1_previous",
        visitorId: "buyer_1",
        startedAt: new Date("2026-11-03T09:00:00.000Z"),
        entryPath: "/old-pricing",
      },
      {
        sessionId: "buyer_2_previous",
        visitorId: "buyer_2",
        startedAt: new Date("2026-11-04T09:00:00.000Z"),
        entryPath: "/old-plans",
      },
      {
        sessionId: "buyer_1_current",
        visitorId: "buyer_1",
        startedAt: new Date("2026-11-10T08:00:00.000Z"),
        entryPath: "/pricing",
        referrerHost: "linkedin.com",
        utmSource: "linkedin-ads",
        utmMedium: "cpc",
        country: "US",
      },
      {
        sessionId: "buyer_2_current",
        visitorId: "buyer_2",
        startedAt: new Date("2026-11-12T08:00:00.000Z"),
        entryPath: "/plans",
        referrerHost: "news.ycombinator.com",
        country: "GB",
      },
      {
        sessionId: "traffic_only",
        visitorId: "visitor_no_purchase",
        startedAt: new Date("2026-11-14T08:00:00.000Z"),
        entryPath: "/about",
      },
    ];
    for (const session of sessions) await insertSession(db, { siteId: "site_revenue", ...session });

    const revenueEvents = [
      [
        "buyer_1_prev",
        "buyer_1_previous",
        "buyer_1",
        "2026-11-03T10:00:00.000Z",
        4_000,
        "USD",
        "old-pay-1",
      ],
      [
        "buyer_2_prev",
        "buyer_2_previous",
        "buyer_2",
        "2026-11-04T10:00:00.000Z",
        2_000,
        "USD",
        "old-pay-2",
      ],
      [
        "buyer_1_pay",
        "buyer_1_current",
        "buyer_1",
        "2026-11-10T09:00:00.000Z",
        10_000,
        "USD",
        "pay-1",
      ],
      [
        "buyer_1_refund",
        "buyer_1_current",
        "buyer_1",
        "2026-11-11T09:00:00.000Z",
        -2_500,
        "USD",
        "refund:refund-1",
      ],
      [
        "buyer_2_pay",
        "buyer_2_current",
        "buyer_2",
        "2026-11-12T09:00:00.000Z",
        5_000,
        "USD",
        "pay-2",
      ],
      [
        "buyer_2_eur",
        "buyer_2_current",
        "buyer_2",
        "2026-11-12T10:00:00.000Z",
        1_000,
        "EUR",
        "pay-eur",
      ],
      [
        "unattributed_pay",
        "unattributed",
        "unattributed",
        "2026-11-13T09:00:00.000Z",
        200,
        "USD",
        "pay-unattributed",
      ],
    ] as const;
    for (const [id, sessionId, visitorId, at, amount, currency, paymentId] of revenueEvents) {
      await insertEvent(db, {
        eventId: crypto.randomUUID(),
        siteId: "site_revenue",
        sessionId,
        visitorId,
        ts: new Date(at),
        type: "revenue",
        path: "/",
        revenueAmount: amount,
        currency,
        paymentId,
        props: { kind: id.includes("refund") ? "refund" : "payment" },
      });
    }
    await insertSession(db, {
      siteId: "site_other",
      sessionId: "other_session",
      visitorId: "other_visitor",
      startedAt: new Date("2026-11-10T08:00:00.000Z"),
    });
    await insertEvent(db, {
      eventId: crypto.randomUUID(),
      siteId: "site_other",
      sessionId: "other_session",
      visitorId: "other_visitor",
      ts: new Date("2026-11-10T09:00:00.000Z"),
      type: "revenue",
      path: "/other",
      revenueAmount: 999_999,
      currency: "USD",
      paymentId: "other-site-payment",
    });

    const firstTouch = await getRevenueDashboardData(db, "site_revenue", range, "UTC", "first");
    const lastTouch = await getRevenueDashboardData(db, "site_revenue", range, "UTC", "last");

    expect(firstTouch.currency).toBe("USD");
    expect(firstTouch.currencies).toEqual([
      { currency: "USD", current: 12_700, previous: 6_000, events: 4 },
      { currency: "EUR", current: 1_000, previous: 0, events: 1 },
    ]);
    expect(firstTouch.visitors).toMatchObject({ current: 3, previous: 2 });
    expect(firstTouch.revenue).toMatchObject({ current: 12_700, previous: 6_000, change: 112 });
    expect(firstTouch.payingCustomers).toMatchObject({ current: 2, previous: 2, change: 0 });
    expect(firstTouch.conversionRate.current).toBeCloseTo(2 / 3);
    expect(firstTouch.conversionRate.previous).toBe(1);
    expect(firstTouch.averageRevenuePerCustomer).toMatchObject({
      current: 6_350,
      previous: 3_000,
      change: 112,
    });
    expect(firstTouch.series).toHaveLength(7);
    expect(firstTouch.series.find((point) => point.day === "2026-11-10")?.revenue).toBe(10_000);
    expect(firstTouch.series.find((point) => point.day === "2026-11-10")?.timestamp).toBe(
      "2026-11-10T00:00:00.000Z",
    );
    expect(firstTouch.series.find((point) => point.day === "2026-11-11")?.revenue).toBe(-2_500);
    expect(firstTouch.sources).toContainEqual({
      channel: "Search",
      referrer: "google.com",
      revenue: 7_500,
      payingCustomers: 1,
    });
    expect(lastTouch.sources).toContainEqual({
      channel: "Paid",
      referrer: "linkedin.com",
      revenue: 7_500,
      payingCustomers: 1,
    });
    expect(firstTouch.landingPages).toContainEqual({
      path: "/pricing",
      revenue: 7_500,
      payingCustomers: 1,
    });
    expect(firstTouch.recentPayments[0]).toMatchObject({
      paymentId: "pay-unattributed",
      currency: "USD",
      channel: "Unattributed",
      referrer: "Unattributed",
    });
    expect(firstTouch.sources).toContainEqual({
      channel: "Unattributed",
      referrer: "Unattributed",
      revenue: 200,
      payingCustomers: 0,
    });
    expect(firstTouch.landingPages.map((page) => page.path)).not.toContain("/");
    expect(firstTouch.recentPayments.find((payment) => payment.kind === "refund")?.amount).toBe(
      -2_500,
    );
    expect(firstTouch.hasRevenue).toBe(true);
  });
});
