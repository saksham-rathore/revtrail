import { insertEvent, insertSession, insertSite, insertUser } from "@revtrail/db/test/fixtures";
import { createPglite } from "@revtrail/db/test/pglite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { getDateRange } from "@/lib/date-range";
import {
  getDemoOffsetMs,
  shiftDateForward,
  shiftIsoForward,
  shiftOrderedTimestampsForward,
  shiftRangeBack,
} from "@/lib/demo-clock";

const mocks = vi.hoisted(() => ({ getDb: vi.fn() }));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));

import { getCachedDemoEvents, getCachedDemoOverview, getCachedDemoRealtime } from "@/lib/demo-data";

describe("demo clock", () => {
  it("shifts a range without changing its duration", () => {
    const range = getDateRange("7d", "UTC", new Date("2026-03-08T16:00:00Z"));
    const offset = 3 * 86_400_000;
    const shifted = shiftRangeBack(range, offset);
    expect(shifted.to.getTime() - shifted.from.getTime()).toBe(
      range.to.getTime() - range.from.getTime(),
    );
    expect(shifted.prevTo.getTime() - shifted.prevFrom.getTime()).toBe(
      range.prevTo.getTime() - range.prevFrom.getTime(),
    );
    expect(shifted.bucket).toBe(range.bucket);
  });

  it("shifts ISO strings forward", () => {
    expect(shiftIsoForward("2026-03-05T16:00:17.000Z", 3 * 86_400_000)).toBe(
      "2026-03-08T16:00:17.000Z",
    );
    expect(shiftDateForward(new Date("2026-03-05T16:00:17Z"), 60_000).toISOString()).toBe(
      "2026-03-05T16:01:17.000Z",
    );
  });

  it("preserves distinct timestamp gaps and ordering after shifting", () => {
    const source = [
      "2026-03-08T16:00:17.000Z",
      "2026-03-08T15:59:47.000Z",
      "2026-03-08T15:58:17.000Z",
    ];
    const offset = 3 * 86_400_000;
    const shifted = shiftOrderedTimestampsForward(source, offset);

    expect(shifted).toEqual(source.map((timestamp) => shiftIsoForward(timestamp, offset)));
    expect(shifted.map(Date.parse)).toEqual(
      [...shifted.map(Date.parse)].sort((left, right) => right - left),
    );
    expect(new Set(shifted).size).toBe(source.length);
  });

  it("spaces exact demo seed ties while keeping older rows in order", () => {
    const source = [
      "2026-03-08T16:00:17.000Z",
      "2026-03-08T16:00:17.000Z",
      "2026-03-08T16:00:17.000Z",
      "2026-03-08T15:55:17.000Z",
    ];
    const shifted = shiftOrderedTimestampsForward(source, 3 * 86_400_000);
    const times = shifted.map(Date.parse);

    expect(new Set(shifted).size).toBe(source.length);
    expect(
      times.every((timestamp, index) => {
        if (index === 0) return true;
        const previous = times[index - 1];
        return previous !== undefined && timestamp < previous;
      }),
    ).toBe(true);
    const oldestSource = source.at(-1);
    expect(times.at(-1)).toBe(oldestSource ? Date.parse(oldestSource) + 3 * 86_400_000 : undefined);
  });

  it("rounds the offset down to a minute and clamps negative offsets to zero", () => {
    const seed = new Date("2026-03-05T16:00:17Z");
    expect(getDemoOffsetMs(seed, new Date("2026-03-08T16:00:42Z"))).toBe(3 * 86_400_000);
    expect(getDemoOffsetMs(new Date("2026-03-08T16:00:00Z"), seed)).toBe(0);
  });
});

describe("demo realtime loader", () => {
  let fixture: Awaited<ReturnType<typeof createPglite>>;
  let site: NonNullable<Awaited<ReturnType<typeof insertSite>>>;
  let seedNow = 0;

  beforeAll(async () => {
    fixture = await createPglite();
    mocks.getDb.mockResolvedValue(fixture.db);
    await insertUser(fixture.db, "demo_owner");
    const now = Date.now();
    seedNow = now;
    const insertedSite = await insertSite(fixture.db, {
      id: "site_demo",
      ownerId: "demo_owner",
      createdAt: new Date(now - 10 * 86_400_000),
    });
    if (!insertedSite) throw new Error("Demo site fixture was not created");
    site = insertedSite;
    await insertEvent(fixture.db, {
      eventId: "00000000-0000-4000-8000-000000000001",
      siteId: site.id,
      sessionId: "session",
      visitorId: "visitor",
      ts: new Date(now - 3 * 86_400_000),
      type: "pageview",
      path: "/",
    });
  });

  afterAll(async () => fixture?.close());

  it("returns online visitors when seed activity is several days old", async () => {
    const snapshot = await getCachedDemoRealtime(site);
    expect(snapshot.onlineVisitors).toBeGreaterThan(0);
    expect(snapshot.pageviews).toBeGreaterThan(0);
    expect(Math.abs(Date.now() - Date.parse(snapshot.events[0]?.ts ?? ""))).toBeLessThan(60_000);
  });

  it("shifts a daily 7d overview series to seven consecutive current dates", async () => {
    const now = seedNow;
    for (let daysAgo = 9; daysAgo >= 3; daysAgo -= 1) {
      const timestamp = new Date(now - daysAgo * 86_400_000);
      const suffix = String(daysAgo).padStart(2, "0");
      await insertSession(fixture.db, {
        siteId: site.id,
        sessionId: `daily_${suffix}`,
        visitorId: `daily_visitor_${suffix}`,
        startedAt: timestamp,
        lastSeen: new Date(timestamp.getTime() + 30_000),
        entryPath: "/daily",
        exitPath: "/daily",
        pageviews: 1,
      });
      await insertEvent(fixture.db, {
        eventId: `00000000-0000-4000-8000-0000000000${suffix}`,
        siteId: site.id,
        sessionId: `daily_${suffix}`,
        visitorId: `daily_visitor_${suffix}`,
        ts: timestamp,
        type: "pageview",
        path: "/daily",
      });
    }

    const overview = await getCachedDemoOverview(site, "7d");
    expect(overview.series).toHaveLength(7);
    const labels = overview.series.map((point) => point.label);
    const formatDay = (date: Date) =>
      new Intl.DateTimeFormat("en", {
        month: "short",
        day: "2-digit",
        timeZone: site.timezone,
      }).format(date);
    expect(labels).toEqual(
      Array.from({ length: 7 }, (_, index) => formatDay(new Date(now - (6 - index) * 86_400_000))),
    );
    expect(overview.series.slice(0, 6).every((point) => point.visitors > 0)).toBe(true);
  });

  it("relabels selected event buckets from their shifted timestamps", async () => {
    for (let daysAgo = 9; daysAgo >= 3; daysAgo -= 1) {
      const suffix = String(daysAgo).padStart(2, "0");
      await insertEvent(fixture.db, {
        eventId: `00000000-0000-4000-8000-0000000001${suffix}`,
        siteId: site.id,
        sessionId: `chart_${suffix}`,
        visitorId: `chart_visitor_${suffix}`,
        ts: new Date(seedNow - daysAgo * 86_400_000),
        type: "custom",
        name: "chart_event",
        path: "/chart",
      });
    }

    const { series } = await getCachedDemoEvents(site, {
      rangeKey: "7d",
      eventName: "chart_event",
      limit: 10,
    });
    expect(series).toHaveLength(7);
    const labels = series?.map((point) => point.label) ?? [];
    const formattedTimestamps = series?.map((point) =>
      new Intl.DateTimeFormat("en", {
        timeZone: site.timezone,
        month: "short",
        day: "2-digit",
      }).format(new Date(point.timestamp)),
    );
    expect(labels).toEqual(formattedTimestamps);
    expect(new Set(labels).size).toBe(7);
  });
});
