import { eq } from "@revtrail/db";
import { events, sessions, sites, usageMonthly, visitors } from "@revtrail/db/schema";
import { insertSite, insertUser } from "@revtrail/db/test/fixtures";
import { createPglite } from "@revtrail/db/test/pglite";
import { describe, expect, it } from "vitest";
import { recordRevenue } from "../../web/src/lib/revenue/record";
import type { QueueMessage } from "./schema";
import { groupBatch, writeBatch } from "./writer";

function makeMessage(
  overrides: Partial<QueueMessage> &
    Pick<QueueMessage, "eventId" | "ts" | "site" | "sessionId" | "visitorId">,
): QueueMessage {
  return {
    type: "pageview",
    hostname: "myapp.com",
    path: "/",
    screenWidth: 1440,
    device: "desktop",
    ...overrides,
  };
}

describe("queue batch grouping", () => {
  it("groups pageviews into sessions and first touch into visitors", () => {
    const grouped = groupBatch([
      makeMessage({
        eventId: "00000000-0000-4000-8000-000000000003",
        ts: "2026-11-15T10:02:00.000Z",
        site: "site_a",
        sessionId: "session_a",
        visitorId: "visitor_a",
        path: "/last",
      }),
      makeMessage({
        eventId: "00000000-0000-4000-8000-000000000001",
        ts: "2026-11-15T10:00:00.000Z",
        site: "site_a",
        sessionId: "session_a",
        visitorId: "visitor_a",
        path: "/first",
        referrer: "https://www.google.com/search",
        referrerHost: "google.com",
        utm: { source: "newsletter", medium: "email", campaign: "launch" },
      }),
      makeMessage({
        eventId: "00000000-0000-4000-8000-000000000002",
        ts: "2026-11-15T10:01:00.000Z",
        site: "site_a",
        sessionId: "session_a",
        visitorId: "visitor_a",
        type: "custom",
        name: "signup",
        path: "/form",
      }),
      makeMessage({
        eventId: "00000000-0000-4000-8000-000000000004",
        ts: "2026-11-15T10:03:00.000Z",
        site: "site_a",
        sessionId: "session_b",
        visitorId: "visitor_a",
        type: "identify",
        path: "/account",
        userId: "user_123",
      }),
      makeMessage({
        eventId: "00000000-0000-4000-8000-000000000005",
        ts: "2026-11-15T10:04:00.000Z",
        site: "site_b",
        sessionId: "session_a",
        visitorId: "visitor_a",
        path: "/other-site",
      }),
    ]);

    expect(grouped.sessions).toHaveLength(3);
    const firstSession = grouped.sessions.find(
      (session) => session.siteId === "site_a" && session.sessionId === "session_a",
    );
    expect(firstSession).toMatchObject({
      entryPath: "/first",
      exitPath: "/last",
      pageviews: 2,
      referrerHost: "google.com",
      utmSource: "newsletter",
    });

    expect(grouped.visitors).toHaveLength(2);
    expect(grouped.visitors.find((visitor) => visitor.siteId === "site_a")).toMatchObject({
      visitorId: "visitor_a",
      userId: "user_123",
      firstReferrerHost: "google.com",
      firstUtmSource: "newsletter",
      firstUtmMedium: "email",
      firstUtmCampaign: "launch",
    });
  });
});

describe("queue batch writer with migrated Postgres schema", () => {
  it("attributes an early payment and its refund once the matching visit arrives", async () => {
    const { db, close } = await createPglite();
    try {
      const siteId = "site_revenue";
      const otherSiteId = "site_other";
      const visitorId = "late_visitor";
      const occurredAt = new Date("2026-11-15T10:01:00.000Z");
      await insertUser(db, "revenue_owner");
      await insertSite(db, { id: siteId, ownerId: "revenue_owner" });
      await insertSite(db, { id: otherSiteId, ownerId: "revenue_owner" });
      const payment = {
        siteId,
        visitorId,
        paymentId: "pay_early",
        amount: 1200,
        currency: "USD",
        occurredAt,
      };
      await recordRevenue(db, payment);
      await recordRevenue(db, { ...payment, siteId: otherSiteId });
      await recordRevenue(db, {
        siteId,
        paymentId: "refund:partial",
        originalPaymentId: payment.paymentId,
        kind: "refund",
        amount: 200,
        currency: "USD",
        occurredAt: new Date("2026-11-15T10:05:00.000Z"),
      });

      const pageview = makeMessage({
        eventId: crypto.randomUUID(),
        site: siteId,
        visitorId,
        sessionId: "earlier_session",
        ts: "2026-11-15T10:00:00.000Z",
        path: "/pricing",
      });
      await writeBatch(db, [
        {
          ...pageview,
          eventId: crypto.randomUUID(),
          sessionId: "later_session",
          ts: "2026-11-15T10:02:00.000Z",
        },
      ]);
      const stillPending = await db.select().from(events).where(eq(events.type, "revenue"));
      expect(stillPending.every((event) => event.sessionId === "unattributed")).toBe(true);

      await writeBatch(db, [pageview]);
      await writeBatch(db, [pageview]);
      expect((await recordRevenue(db, { ...payment, visitorId: null })).inserted).toBe(false);
      const revenue = await db.select().from(events).where(eq(events.type, "revenue"));
      const reconciled = revenue.filter((event) => event.siteId === siteId);
      expect(reconciled.map(({ revenueAmount }) => revenueAmount).sort()).toEqual([-200, 1200]);
      for (const event of reconciled) {
        expect(event).toMatchObject({
          visitorId,
          sessionId: "earlier_session",
          path: "/pricing",
          pendingAttributionVisitorId: null,
        });
      }
      expect(revenue.find((event) => event.siteId === otherSiteId)).toMatchObject({
        sessionId: "unattributed",
        pendingAttributionVisitorId: visitorId,
      });
    } finally {
      await close();
    }
  });

  it("persists batches idempotently and merges session and visitor first touch", async () => {
    const { db, close } = await createPglite();
    try {
      await insertUser(db, "writer_owner");
      await insertSite(db, { id: "site_writer", ownerId: "writer_owner" });

      const firstBatch = [
        makeMessage({
          eventId: "00000000-0000-4000-8000-000000000101",
          ts: "2026-11-15T10:00:00.000Z",
          site: "site_writer",
          sessionId: "session_writer",
          visitorId: "visitor_writer",
          path: "/landing",
          referrer: "https://google.com/search",
          referrerHost: "google.com",
          utm: { source: "newsletter", medium: "email", campaign: "launch" },
          country: "US",
          device: "desktop",
        }),
        makeMessage({
          eventId: "00000000-0000-4000-8000-000000000102",
          ts: "2026-11-15T10:01:00.000Z",
          site: "site_writer",
          sessionId: "session_writer",
          visitorId: "visitor_writer",
          type: "custom",
          name: "signup",
          path: "/signup",
        }),
        makeMessage({
          eventId: "00000000-0000-4000-8000-000000000103",
          ts: "2026-11-15T10:02:00.000Z",
          site: "site_writer",
          sessionId: "session_writer",
          visitorId: "visitor_writer",
          path: "/pricing",
        }),
      ];
      const secondBatch = [
        makeMessage({
          eventId: "00000000-0000-4000-8000-000000000104",
          ts: "2026-11-15T10:03:00.000Z",
          site: "site_writer",
          sessionId: "session_writer",
          visitorId: "visitor_writer",
          path: "/checkout",
          referrer: "https://later.example.test/",
          referrerHost: "later.example.test",
          utm: { source: "later", medium: "paid", campaign: "later-campaign" },
          country: "CA",
          device: "mobile",
        }),
        makeMessage({
          eventId: "00000000-0000-4000-8000-000000000105",
          ts: "2026-11-15T10:04:00.000Z",
          site: "site_writer",
          sessionId: "session_writer",
          visitorId: "visitor_writer",
          type: "identify",
          path: "/account",
          userId: "customer_42",
        }),
      ];

      await writeBatch(db, firstBatch);
      await writeBatch(db, secondBatch);
      await writeBatch(db, firstBatch);

      const storedEvents = await db.select().from(events);
      const [storedSession] = await db.select().from(sessions);
      const [storedVisitor] = await db.select().from(visitors);
      const [storedUsage] = await db.select().from(usageMonthly);
      expect(storedEvents).toHaveLength(5);
      expect(storedEvents.map(({ eventId }) => eventId).sort()).toEqual(
        [...firstBatch, ...secondBatch].map(({ eventId }) => eventId).sort(),
      );
      expect(storedSession).toMatchObject({
        siteId: "site_writer",
        sessionId: "session_writer",
        visitorId: "visitor_writer",
        startedAt: new Date("2026-11-15T10:00:00.000Z"),
        lastSeen: new Date("2026-11-15T10:04:00.000Z"),
        entryPath: "/landing",
        exitPath: "/checkout",
        pageviews: 3,
        referrer: "https://google.com/search",
        referrerHost: "google.com",
        utmSource: "newsletter",
        utmMedium: "email",
        utmCampaign: "launch",
        country: "US",
        device: "desktop",
      });
      expect(storedVisitor).toMatchObject({
        siteId: "site_writer",
        visitorId: "visitor_writer",
        firstSeen: new Date("2026-11-15T10:00:00.000Z"),
        lastSeen: new Date("2026-11-15T10:04:00.000Z"),
        userId: "customer_42",
        firstReferrerHost: "google.com",
        firstUtmSource: "newsletter",
        firstUtmMedium: "email",
        firstUtmCampaign: "launch",
      });
      expect(storedUsage).toMatchObject({ siteId: "site_writer", month: "2026-11", events: 5 });
    } finally {
      await close();
    }
  });

  it("adds usage once per site and sets all owner sites over the 110% threshold", async () => {
    const { db, close } = await createPglite();
    try {
      await insertUser(db, "usage_owner");
      await insertSite(db, { id: "site_usage_a", ownerId: "usage_owner" });
      await insertSite(db, { id: "site_usage_b", ownerId: "usage_owner" });
      await db.insert(usageMonthly).values([
        { siteId: "site_usage_a", month: "2026-11", events: 6_000 },
        { siteId: "site_usage_b", month: "2026-11", events: 5_000 },
      ]);

      await writeBatch(
        db,
        [
          makeMessage({
            eventId: "00000000-0000-4000-8000-000000000201",
            ts: "2026-11-15T10:00:00.000Z",
            site: "site_usage_a",
            sessionId: "usage_session_a",
            visitorId: "usage_visitor_a",
            type: "custom",
            name: "signup",
          }),
        ],
        new Date("2026-11-15T10:00:00.000Z"),
      );

      const ownerSites = await db.select().from(sites);
      expect(ownerSites).toHaveLength(2);
      expect(
        ownerSites.every((site) => site.overLimitAt?.toISOString() === "2026-11-15T10:00:00.000Z"),
      ).toBe(true);
      const usage = await db.select().from(usageMonthly);
      expect(
        usage
          .map(({ siteId, events }) => [siteId, events] as const)
          .sort(([leftSite], [rightSite]) => leftSite.localeCompare(rightSite)),
      ).toEqual([
        ["site_usage_a", 6_001],
        ["site_usage_b", 5_000],
      ]);
    } finally {
      await close();
    }
  });

  it("clears old over-limit flags while recording a new UTC month", async () => {
    const { db, close } = await createPglite();
    try {
      await insertUser(db, "rollover_owner");
      await insertSite(db, { id: "site_rollover", ownerId: "rollover_owner" });
      await db
        .update(sites)
        .set({ overLimitAt: new Date("2026-11-15T12:00:00.000Z") })
        .where(eq(sites.id, "site_rollover"));

      await writeBatch(
        db,
        [
          makeMessage({
            eventId: "00000000-0000-4000-8000-000000000202",
            ts: "2026-12-01T00:00:01.000Z",
            site: "site_rollover",
            sessionId: "rollover_session",
            visitorId: "rollover_visitor",
          }),
        ],
        new Date("2026-12-01T00:00:01.000Z"),
      );

      const [site] = await db.select().from(sites).where(eq(sites.id, "site_rollover"));
      expect(site?.overLimitAt).toBeNull();
      const [usage] = await db.select().from(usageMonthly);
      expect(usage).toMatchObject({ month: "2026-12", events: 1 });
    } finally {
      await close();
    }
  });
});
