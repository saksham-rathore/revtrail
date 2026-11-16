import { insertEvent, insertSession, insertSite, insertUser } from "@revtrail/db/test/fixtures";
import { createPglite } from "@revtrail/db/test/pglite";
import { describe, expect, it } from "vitest";
import { getDateRange } from "@/lib/date-range";
import {
  getOverviewData,
  getOverviewKpis,
  getOverviewSeries,
  OVERVIEW_QUERY_COUNT,
} from "@/lib/queries/overview";

const timezone = "America/Los_Angeles";
const range = getDateRange("yesterday", timezone, new Date("2026-11-02T20:00:00.000Z"));

async function withFixture<T>(
  run: (db: Awaited<ReturnType<typeof createPglite>>["db"]) => Promise<T>,
): Promise<T> {
  const { db, close } = await createPglite();
  try {
    await insertUser(db, "overview_owner");
    await insertSite(db, { id: "site_fixture", ownerId: "overview_owner", timezone });
    await insertSite(db, { id: "site_other", ownerId: "overview_owner", timezone });

    await insertSession(db, {
      siteId: "site_fixture",
      sessionId: "current_1",
      visitorId: "shared",
      startedAt: new Date("2026-11-01T08:10:00.000Z"),
      lastSeen: new Date("2026-11-01T10:10:00.000Z"),
      entryPath: "/",
      exitPath: "/pricing",
      pageviews: 2,
      referrer: "https://www.google.com/search?q=revtrail",
      referrerHost: "www.google.com",
      country: "US",
      utmSource: "google",
      utmMedium: "organic",
      utmCampaign: "launch",
    });
    await insertSession(db, {
      siteId: "site_fixture",
      sessionId: "current_2",
      visitorId: "shared",
      startedAt: new Date("2026-11-01T17:00:00.000Z"),
      lastSeen: new Date("2026-11-01T17:01:00.000Z"),
      entryPath: "/pricing",
      exitPath: "/pricing",
      pageviews: 1,
    });
    await insertSession(db, {
      siteId: "site_fixture",
      sessionId: "current_3",
      visitorId: "visitor_2",
      startedAt: new Date("2026-11-01T18:00:00.000Z"),
      lastSeen: new Date("2026-11-01T18:10:00.000Z"),
      entryPath: "/about",
      exitPath: "/about",
      pageviews: 2,
    });
    await insertSession(db, {
      siteId: "site_fixture",
      sessionId: "previous_1",
      visitorId: "visitor_previous",
      startedAt: new Date("2026-10-31T09:00:00.000Z"),
      lastSeen: new Date("2026-10-31T09:01:00.000Z"),
      entryPath: "/old",
      exitPath: "/old",
      pageviews: 1,
    });
    await insertSession(db, {
      siteId: "site_other",
      sessionId: "other_1",
      visitorId: "other_visitor",
      startedAt: new Date("2026-11-01T08:10:00.000Z"),
      lastSeen: new Date("2026-11-01T08:11:00.000Z"),
      entryPath: "/foreign",
      exitPath: "/foreign",
      pageviews: 1,
    });

    const pageviews = [
      [
        "00000000-0000-4000-8000-000000000201",
        "current_1",
        "shared",
        "2026-11-01T08:10:00.000Z",
        "/",
      ],
      [
        "00000000-0000-4000-8000-000000000202",
        "current_1",
        "shared",
        "2026-11-01T09:05:00.000Z",
        "/pricing",
      ],
      [
        "00000000-0000-4000-8000-000000000203",
        "current_2",
        "shared",
        "2026-11-01T17:00:00.000Z",
        "/pricing",
      ],
      [
        "00000000-0000-4000-8000-000000000204",
        "current_3",
        "visitor_2",
        "2026-11-01T18:00:00.000Z",
        "/about",
      ],
      [
        "00000000-0000-4000-8000-000000000205",
        "current_3",
        "visitor_2",
        "2026-11-01T18:01:00.000Z",
        "/about",
      ],
      [
        "00000000-0000-4000-8000-000000000206",
        "previous_1",
        "visitor_previous",
        "2026-10-31T09:00:00.000Z",
        "/old",
      ],
    ] as const;
    for (const [eventId, sessionId, visitorId, ts, path] of pageviews) {
      await insertEvent(db, {
        eventId,
        siteId: "site_fixture",
        sessionId,
        visitorId,
        ts: new Date(ts),
        type: "pageview",
        path,
      });
    }
    await insertEvent(db, {
      eventId: "00000000-0000-4000-8000-000000000207",
      siteId: "site_other",
      sessionId: "other_1",
      visitorId: "other_visitor",
      ts: new Date("2026-11-01T08:10:00.000Z"),
      type: "pageview",
      path: "/foreign",
    });
    const revenueEvents = [
      [
        "00000000-0000-4000-8000-000000000208",
        "current_1",
        "shared",
        "2026-11-01T08:20:00.000Z",
        12_900,
        "pay-google",
      ],
      [
        "00000000-0000-4000-8000-000000000209",
        "current_1",
        "shared",
        "2026-11-01T08:30:00.000Z",
        -2_000,
        "refund-google",
      ],
      [
        "00000000-0000-4000-8000-000000000210",
        "current_3",
        "visitor_2",
        "2026-11-01T18:02:00.000Z",
        5_000,
        "pay-direct",
      ],
      [
        "00000000-0000-4000-8000-000000000211",
        "previous_1",
        "visitor_previous",
        "2026-10-31T09:30:00.000Z",
        10_000,
        "pay-previous",
      ],
      [
        "00000000-0000-4000-8000-000000000212",
        "other_1",
        "other_visitor",
        "2026-11-01T08:20:00.000Z",
        999_999,
        "pay-other-site",
      ],
    ] as const;
    for (const [eventId, sessionId, visitorId, ts, revenueAmount, paymentId] of revenueEvents) {
      await insertEvent(db, {
        eventId,
        siteId: sessionId === "other_1" ? "site_other" : "site_fixture",
        sessionId,
        visitorId,
        ts: new Date(ts),
        type: "revenue",
        path: "/pricing",
        revenueAmount,
        currency: "USD",
        paymentId,
      });
    }
    return await run(db);
  } finally {
    await close();
  }
}

describe("overview aggregate queries", () => {
  it("returns exact current and previous metrics using session-based visitors", async () => {
    const kpis = await withFixture((db) => getOverviewKpis(db, "site_fixture", range));

    expect(kpis).toEqual({
      visitors: { current: 2, previous: 1 },
      pageviews: { current: 5, previous: 1 },
      sessions: { current: 3, previous: 1 },
      bounceRate: { current: 1 / 3, previous: 1 },
      avgDuration: { current: 3_900_000, previous: null },
      revenue: { current: 15_900, previous: 10_000 },
      revenuePerVisitor: { current: 7_950, previous: 10_000 },
      revenueCurrency: "USD",
    });
  });

  it("uses site-local buckets across the 25-hour fall-back day and zero-fills empty hours", async () => {
    expect(range.from).toEqual(new Date("2026-11-01T07:00:00.000Z"));
    expect(range.to).toEqual(new Date("2026-11-02T08:00:00.000Z"));

    const series = await withFixture((db) =>
      getOverviewSeries(db, "site_fixture", range, timezone),
    );
    expect(series).toHaveLength(24);
    expect(series[0]).toMatchObject({ label: "00:00", visitors: 0, pageviews: 0, sessions: 0 });
    expect(series[1]).toMatchObject({ label: "01:00", visitors: 1, pageviews: 2, sessions: 1 });
    expect(series[2]).toMatchObject({
      label: "02:00",
      previousVisitors: 1,
      previousPageviews: 1,
      previousSessions: 1,
      previousRevenue: 10_000,
      previousPayments: 1,
    });
    expect(series[9]).toMatchObject({ label: "09:00", visitors: 1, sessions: 1, bounceRate: 1 });
    expect(series[10]).toMatchObject({
      label: "10:00",
      visitors: 1,
      sessions: 1,
      avgDuration: 600_000,
      revenue: 5_000,
      payments: 1,
    });
    expect(series[3]?.pageviews).toBe(0);
  });

  it("returns bucket payment details and source revenue within six bounded queries", async () => {
    expect(OVERVIEW_QUERY_COUNT).toBe(6);
    const overview = await withFixture((db) =>
      getOverviewData(db, "site_fixture", range, timezone),
    );

    expect(overview.recentPayments).toEqual([
      {
        id: "00000000-0000-4000-8000-000000000210",
        amount: 5000,
        currency: "USD",
        occurredAt: "2026-11-01T18:02:00.000Z",
        source: "Direct",
        host: null,
        country: null,
      },
      {
        id: "00000000-0000-4000-8000-000000000209",
        amount: -2000,
        currency: "USD",
        occurredAt: "2026-11-01T08:30:00.000Z",
        source: "Google",
        host: "www.google.com",
        country: "US",
      },
      {
        id: "00000000-0000-4000-8000-000000000208",
        amount: 12900,
        currency: "USD",
        occurredAt: "2026-11-01T08:20:00.000Z",
        source: "Google",
        host: "www.google.com",
        country: "US",
      },
    ]);
    expect(overview.series[1]).toMatchObject({
      label: "01:00",
      revenue: 10_900,
      payments: 1,
      topSource: "Google",
    });
    expect(overview.panels.channels.find((item) => item.key === "Search")).toMatchObject({
      revenue: 10_900,
      paymentCount: 1,
    });
    expect(overview.panels.referrers.find((item) => item.key === "google.com")).toMatchObject({
      label: "Google",
      revenue: 10_900,
      paymentCount: 1,
    });
    expect(overview.panels.campaigns.find((item) => item.key === "launch")).toMatchObject({
      revenue: 10_900,
      paymentCount: 1,
    });
    expect(overview.panels.aiAssistants).toEqual([]);
  });
});
