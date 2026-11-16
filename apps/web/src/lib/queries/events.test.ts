import { insertEvent, insertSession, insertSite, insertUser } from "@revtrail/db/test/fixtures";
import { createPglite } from "@revtrail/db/test/pglite";
import { afterEach, describe, expect, it } from "vitest";
import { getEventsOverview, percentChange } from "@/lib/queries/events";

describe("event helpers", () => {
  it("calculates rounded percent change", () => {
    expect(percentChange(12, 10)).toBe(20);
    expect(percentChange(7, 10)).toBe(-30);
    expect(percentChange(0, 0)).toBe(0);
    expect(percentChange(4, 0)).toBeNull();
  });
});

describe("event overview query", () => {
  let fixture: Awaited<ReturnType<typeof createPglite>> | undefined;

  afterEach(async () => {
    await fixture?.close();
    fixture = undefined;
  });

  it("counts custom events and their distinct visitors across both periods", async () => {
    fixture = await createPglite();
    const { db } = fixture;
    await insertUser(db, "events_owner");
    await insertSite(db, { id: "site_events", ownerId: "events_owner" });

    const sessions: [sessionId: string, visitorId: string, startedAt: string][] = [
      ["current_a", "current_a", "2026-11-12T10:00:00.000Z"],
      ["current_b", "current_b", "2026-11-12T11:00:00.000Z"],
      ["page_only", "page_only", "2026-11-12T12:00:00.000Z"],
    ];
    for (const [sessionId, visitorId, startedAt] of sessions) {
      await insertSession(db, {
        siteId: "site_events",
        sessionId,
        visitorId,
        startedAt: new Date(startedAt),
      });
    }

    const currentCustomEvents: [name: string, visitorId: string][] = [
      ["signup", "current_a"],
      ["signup", "current_a"],
      ["signup", "current_b"],
      ...Array.from({ length: 11 }, (_, index): [string, string] => [
        `event_${index}`,
        index % 2 ? "current_b" : "current_a",
      ]),
    ];
    for (const [index, [name, visitorId]] of currentCustomEvents.entries()) {
      await insertEvent(db, {
        eventId: crypto.randomUUID(),
        siteId: "site_events",
        sessionId: visitorId,
        visitorId,
        ts: new Date(`2026-11-${String(11 + (index % 5)).padStart(2, "0")}T10:00:00.000Z`),
        type: "custom",
        name,
        path: "/signup",
      });
    }

    const previousCustomEvents: [name: string, visitorId: string, day: string][] = [
      ["signup", "previous_a", "04"],
      ["event_0", "previous_b", "05"],
    ];
    for (const [name, visitorId, day] of previousCustomEvents) {
      await insertEvent(db, {
        eventId: crypto.randomUUID(),
        siteId: "site_events",
        sessionId: visitorId,
        visitorId,
        ts: new Date(`2026-11-${day}T10:00:00.000Z`),
        type: "custom",
        name,
        path: "/signup",
      });
    }

    await insertEvent(db, {
      eventId: crypto.randomUUID(),
      siteId: "site_events",
      sessionId: "page_only",
      visitorId: "page_only",
      ts: new Date("2026-11-12T12:00:00.000Z"),
      type: "pageview",
      path: "/",
    });

    const overview = await getEventsOverview(db, "site_events", {
      from: new Date("2026-11-10T00:00:00.000Z"),
      to: new Date("2026-11-17T00:00:00.000Z"),
      prevFrom: new Date("2026-11-03T00:00:00.000Z"),
      prevTo: new Date("2026-11-10T00:00:00.000Z"),
      label: "Last 7 days",
      bucket: "day",
    });

    expect(overview).toMatchObject({
      totalVisitors: 3,
      totalEvents: 14,
      previousTotalEvents: 2,
      uniqueVisitors: 2,
      previousUniqueVisitors: 2,
      hasMore: true,
    });
    expect(overview.events).toHaveLength(10);
    expect(overview.events.reduce((sum, event) => sum + event.count, 0)).toBeLessThan(
      overview.totalEvents,
    );
    expect(overview.events).toContainEqual(
      expect.objectContaining({ name: "signup", count: 3, uniqueVisitors: 2, previousCount: 1 }),
    );
  });
});
