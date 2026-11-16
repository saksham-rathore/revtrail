import { insertEvent, insertSession, insertSite, insertUser } from "@revtrail/db/test/fixtures";
import { createPglite } from "@revtrail/db/test/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDateRange } from "@/lib/date-range";
import { getEventProperties, getEventSeries, getEventsOverview } from "@/lib/queries/events";
import { getOverviewData } from "@/lib/queries/overview";
import { getRealtimeSnapshot } from "@/lib/queries/realtime";
import { findOwnedSite } from "@/lib/queries/sites";
import { getLandingPages, getSourceReport } from "@/lib/queries/sources";

const range = getDateRange("7d", "UTC", new Date("2026-11-16T12:00:00.000Z"));
let fixture: Awaited<ReturnType<typeof createPglite>>;

beforeAll(async () => {
  fixture = await createPglite();
  const { db } = fixture;
  await insertUser(db, "owner_a");
  await insertUser(db, "owner_b");
  await insertSite(db, { id: "site_a", ownerId: "owner_a", timezone: "UTC" });
  await insertSite(db, { id: "site_b", ownerId: "owner_b", timezone: "UTC" });
  await insertSite(db, { id: "site_demo", ownerId: "owner_a", timezone: "UTC" });
  await insertSite(db, { id: "site_rt_a", ownerId: "owner_a", timezone: "UTC" });
  await insertSite(db, { id: "site_rt_b", ownerId: "owner_b", timezone: "UTC" });

  await insertSession(db, {
    siteId: "site_a",
    sessionId: "a_current_1",
    visitorId: "shared_visitor",
    startedAt: new Date("2026-11-15T10:00:00.000Z"),
    lastSeen: new Date("2026-11-15T10:04:00.000Z"),
    entryPath: "/landing",
    exitPath: "/pricing",
    pageviews: 2,
    referrer: "https://www.google.com/search",
    referrerHost: "www.google.com",
    utmSource: "google",
    utmMedium: "organic",
    utmCampaign: "fall-launch",
    country: "US",
    region: "California",
    city: "San Francisco",
    device: "desktop",
    browser: "Chrome",
    os: "macOS",
  });
  await insertSession(db, {
    siteId: "site_a",
    sessionId: "a_current_2",
    visitorId: "visitor_a2",
    startedAt: new Date("2026-11-15T11:00:00.000Z"),
    lastSeen: new Date("2026-11-15T11:00:30.000Z"),
    entryPath: "/pricing",
    exitPath: "/pricing",
    pageviews: 1,
    country: "CA",
    region: "Ontario",
    city: "Toronto",
    device: "mobile",
    browser: "Safari",
    os: "iOS",
  });
  await insertSession(db, {
    siteId: "site_a",
    sessionId: "a_previous",
    visitorId: "visitor_previous",
    startedAt: new Date("2026-11-05T10:00:00.000Z"),
    lastSeen: new Date("2026-11-05T10:01:00.000Z"),
    entryPath: "/archive",
    exitPath: "/archive",
    pageviews: 1,
    referrerHost: "reddit.com",
    utmSource: "reddit",
  });
  await insertSession(db, {
    siteId: "site_b",
    sessionId: "b_current",
    visitorId: "shared_visitor",
    startedAt: new Date("2026-11-15T10:00:00.000Z"),
    lastSeen: new Date("2026-11-15T10:20:00.000Z"),
    entryPath: "/foreign",
    exitPath: "/foreign",
    pageviews: 7,
    referrerHost: "evil.example",
    utmSource: "secret-campaign",
    utmMedium: "paid",
    utmCampaign: "private",
  });

  const rows = [
    {
      eventId: "00000000-0000-4000-8000-000000000301",
      siteId: "site_a",
      sessionId: "a_current_1",
      visitorId: "shared_visitor",
      ts: "2026-11-15T10:00:00.000Z",
      type: "pageview" as const,
      path: "/landing",
    },
    {
      eventId: "00000000-0000-4000-8000-000000000302",
      siteId: "site_a",
      sessionId: "a_current_1",
      visitorId: "shared_visitor",
      ts: "2026-11-15T10:02:00.000Z",
      type: "pageview" as const,
      path: "/pricing",
    },
    {
      eventId: "00000000-0000-4000-8000-000000000303",
      siteId: "site_a",
      sessionId: "a_current_1",
      visitorId: "shared_visitor",
      ts: "2026-11-15T10:01:00.000Z",
      type: "engagement" as const,
      path: "/landing",
      durationMs: 3_000,
    },
    {
      eventId: "00000000-0000-4000-8000-000000000304",
      siteId: "site_a",
      sessionId: "a_current_1",
      visitorId: "shared_visitor",
      ts: "2026-11-15T10:03:00.000Z",
      type: "engagement" as const,
      path: "/pricing",
      durationMs: 5_000,
    },
    {
      eventId: "00000000-0000-4000-8000-000000000305",
      siteId: "site_a",
      sessionId: "a_current_1",
      visitorId: "shared_visitor",
      ts: "2026-11-15T10:02:30.000Z",
      type: "custom" as const,
      name: "signup",
      path: "/signup",
      props: { plan: "pro", method: "card" },
    },
    {
      eventId: "00000000-0000-4000-8000-000000000306",
      siteId: "site_a",
      sessionId: "a_current_1",
      visitorId: "shared_visitor",
      ts: "2026-11-15T10:03:30.000Z",
      type: "custom" as const,
      name: "signup",
      path: "/signup",
      props: { plan: "pro", method: "card" },
    },
    {
      eventId: "00000000-0000-4000-8000-000000000307",
      siteId: "site_a",
      sessionId: "a_current_2",
      visitorId: "visitor_a2",
      ts: "2026-11-15T11:00:00.000Z",
      type: "pageview" as const,
      path: "/pricing",
    },
    {
      eventId: "00000000-0000-4000-8000-000000000308",
      siteId: "site_a",
      sessionId: "a_previous",
      visitorId: "visitor_previous",
      ts: "2026-11-05T10:00:00.000Z",
      type: "pageview" as const,
      path: "/archive",
    },
    {
      eventId: "00000000-0000-4000-8000-000000000309",
      siteId: "site_a",
      sessionId: "a_previous",
      visitorId: "visitor_previous",
      ts: "2026-11-05T10:00:30.000Z",
      type: "custom" as const,
      name: "signup",
      path: "/signup",
      props: { plan: "free", method: "email" },
    },
    {
      eventId: "00000000-0000-4000-8000-000000000310",
      siteId: "site_b",
      sessionId: "b_current",
      visitorId: "shared_visitor",
      ts: "2026-11-15T10:00:00.000Z",
      type: "pageview" as const,
      path: "/foreign",
    },
    {
      eventId: "00000000-0000-4000-8000-000000000311",
      siteId: "site_b",
      sessionId: "b_current",
      visitorId: "shared_visitor",
      ts: "2026-11-15T10:01:00.000Z",
      type: "custom" as const,
      name: "signup",
      path: "/foreign",
      props: { plan: "secret" },
    },
  ];
  for (const row of rows)
    await insertEvent(db, { hostname: "example.test", ...row, ts: new Date(row.ts) });

  const liveNow = new Date(Date.now() - 60_000);
  await insertSession(db, {
    siteId: "site_rt_a",
    sessionId: "live_a",
    visitorId: "live_visitor",
    startedAt: new Date(liveNow.getTime() - 2 * 60_000),
    lastSeen: liveNow,
    entryPath: "/live",
    exitPath: "/live",
    pageviews: 1,
    referrerHost: null,
  });
  await insertSession(db, {
    siteId: "site_rt_b",
    sessionId: "live_b",
    visitorId: "foreign_live",
    startedAt: new Date(liveNow.getTime() - 2 * 60_000),
    lastSeen: liveNow,
    entryPath: "/foreign-live",
    exitPath: "/foreign-live",
    pageviews: 1,
  });
  await insertEvent(db, {
    eventId: "00000000-0000-4000-8000-000000000312",
    siteId: "site_rt_a",
    sessionId: "live_a",
    visitorId: "live_visitor",
    ts: liveNow,
    type: "pageview",
    path: "/live",
  });
  await insertEvent(db, {
    eventId: "00000000-0000-4000-8000-000000000313",
    siteId: "site_rt_a",
    sessionId: "live_a",
    visitorId: "live_visitor",
    ts: new Date(liveNow.getTime() + 10_000),
    type: "custom",
    name: "live_action",
    path: "/live",
  });
  await insertEvent(db, {
    eventId: "00000000-0000-4000-8000-000000000314",
    siteId: "site_rt_b",
    sessionId: "live_b",
    visitorId: "foreign_live",
    ts: liveNow,
    type: "pageview",
    path: "/foreign-live",
  });
});

afterAll(async () => {
  await fixture.close();
});

describe("migrated query integration and tenant isolation", () => {
  it("returns exact overview, event, source, and landing-page reports for one site", async () => {
    const { db } = fixture;
    const overview = await getOverviewData(db, "site_a", range, "UTC");
    expect(overview.kpis).toEqual({
      visitors: { current: 2, previous: 1 },
      pageviews: { current: 3, previous: 1 },
      sessions: { current: 2, previous: 1 },
      bounceRate: { current: 0.5, previous: 1 },
      avgDuration: { current: 240_000, previous: null },
      revenue: { current: 0, previous: 0 },
      revenuePerVisitor: { current: 0, previous: 0 },
      revenueCurrency: null,
    });
    expect(overview.panels.entryPages.map(({ key, count }) => ({ key, count }))).toEqual([
      { key: "/landing", count: 1 },
      { key: "/pricing", count: 1 },
    ]);
    expect(overview.panels.pages).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ key: "/landing", count: 1 }),
        expect.objectContaining({ key: "/pricing", count: 2 }),
      ]),
    );
    expect(overview.events).toEqual([
      expect.objectContaining({ key: "signup", count: 2, visitors: 1, conversionRate: 50 }),
    ]);
    expect(overview.hasData).toBe(true);

    const eventOverview = await getEventsOverview(db, "site_a", range);
    expect(eventOverview).toEqual({
      totalVisitors: 2,
      totalEvents: 2,
      previousTotalEvents: 1,
      uniqueVisitors: 1,
      previousUniqueVisitors: 1,
      averageTimeOnPageMs: 4_000,
      events: [{ name: "signup", count: 2, uniqueVisitors: 1, previousCount: 1 }],
      hasMore: false,
    });
    const eventSeries = await getEventSeries(db, "site_a", range, "UTC", "signup");
    expect(eventSeries).toHaveLength(7);
    expect(eventSeries[0]?.count).toBe(0);
    expect(eventSeries[5]).toMatchObject({ label: "Nov 15", count: 2 });
    expect(await getEventProperties(db, "site_a", range, "signup")).toEqual([
      { key: "method", values: [{ value: "card", count: 2 }] },
      { key: "plan", values: [{ value: "pro", count: 2 }] },
    ]);

    const channels = await getSourceReport(db, "site_a", range, { kind: "channels" });
    expect(channels).toMatchObject({
      totalVisitors: 2,
      totalSessions: 2,
      previousVisitors: 1,
      hasMore: false,
    });
    expect(channels.items).toEqual([
      expect.objectContaining({
        key: "Direct",
        name: "Direct",
        visitors: 1,
        sessions: 1,
        bounceRate: 1,
      }),
      expect.objectContaining({
        key: "Search",
        name: "Search",
        visitors: 1,
        sessions: 1,
        bounceRate: 0,
        avgSessionDurationMs: 240_000,
      }),
      expect.objectContaining({
        key: "Social",
        name: "Social",
        visitors: 0,
        sessions: 0,
        visitorChange: -100,
      }),
    ]);

    const referrers = await getSourceReport(db, "site_a", range, { kind: "referrers" });
    expect(referrers.items.map(({ key, name }) => ({ key, name }))).toEqual([
      { key: "Direct", name: "Direct" },
      { key: "google.com", name: "Google" },
      { key: "reddit.com", name: "Reddit" },
    ]);
    const campaigns = await getSourceReport(db, "site_a", range, {
      kind: "utm",
      utmField: "campaign",
    });
    expect(campaigns.items.map(({ key, name }) => ({ key, name }))).toEqual([
      { key: "(not set)", name: "Not set" },
      { key: "fall-launch", name: "fall-launch" },
    ]);
    expect(await getLandingPages(db, "site_a", range, "google.com")).toEqual({
      items: [{ path: "/landing", visitors: 1, sessions: 1 }],
      hasMore: false,
    });
    expect(await getLandingPages(db, "site_a", range, "Direct")).toEqual({
      items: [{ path: "/pricing", visitors: 1, sessions: 1 }],
      hasMore: false,
    });
  });

  it("limits every dashboard query and owned-site lookup to the requested tenant", async () => {
    const { db } = fixture;
    expect(await findOwnedSite(db, "site_b", "owner_a")).toBeNull();
    expect((await findOwnedSite(db, "site_b", "owner_b"))?.id).toBe("site_b");

    const siteB = await getOverviewData(db, "site_b", range, "UTC");
    expect(siteB.kpis.visitors.current).toBe(1);
    expect(siteB.panels.entryPages.map(({ key }) => key)).toEqual(["/foreign"]);
    expect(siteB.events).toEqual([
      expect.objectContaining({ key: "signup", count: 1, visitors: 1, conversionRate: 100 }),
    ]);

    expect((await getEventsOverview(db, "site_b", range)).events).toEqual([
      { name: "signup", count: 1, uniqueVisitors: 1, previousCount: 0 },
    ]);
    expect(await getEventProperties(db, "site_b", range, "signup")).toEqual([
      { key: "plan", values: [{ value: "secret", count: 1 }] },
    ]);
    expect(
      (await getSourceReport(db, "site_b", range, { kind: "utm", utmField: "campaign" })).items,
    ).toEqual([expect.objectContaining({ key: "private", sessions: 1 })]);
    expect(await getLandingPages(db, "site_b", range, "evil.example")).toEqual({
      items: [{ path: "/foreign", visitors: 1, sessions: 1 }],
      hasMore: false,
    });

    const snapshot = await getRealtimeSnapshot(
      db,
      "site_rt_a",
      new Date(Date.now() - 60 * 60_000),
      "Asia/Kolkata",
    );
    expect(snapshot.onlineVisitors).toBe(1);
    expect(snapshot.pageviews).toBe(1);
    expect(snapshot.topPages).toEqual([{ path: "/live", count: 1 }]);
    expect(snapshot.topSources).toEqual([{ source: "Direct", visitors: 1 }]);
    expect(snapshot.events.map(({ name, path }) => ({ name, path }))).toEqual([
      { name: "live_action", path: "/live" },
      { name: null, path: "/live" },
    ]);
    expect(snapshot.events.map(({ type }) => type)).toEqual(["custom", "pageview"]);
    expect(snapshot.pageviewMinutes).toHaveLength(30);
  });
});
