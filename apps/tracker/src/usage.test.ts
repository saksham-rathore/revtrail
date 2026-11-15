import { describe, expect, it } from "vitest";
import type { QueueMessage } from "./schema";
import { countMonthlyUsage, exceedsMonthlyLimit, isOverLimitForMonth, utcMonthKey } from "./usage";

function message(
  overrides: Partial<QueueMessage> & Pick<QueueMessage, "eventId" | "ts" | "site">,
): QueueMessage {
  return {
    type: "pageview",
    hostname: "example.test",
    path: "/",
    visitorId: "visitor",
    sessionId: "session",
    screenWidth: 1440,
    device: "desktop",
    ...overrides,
  };
}

describe("monthly usage helpers", () => {
  it("counts pageviews, custom, engagement, and identify events by UTC site-month", () => {
    const counts = countMonthlyUsage([
      message({ eventId: "a", ts: "2026-11-30T23:59:00.000Z", site: "site_a" }),
      message({
        eventId: "b",
        ts: "2026-11-30T23:59:01.000Z",
        site: "site_a",
        type: "custom",
        name: "signup",
      }),
      message({
        eventId: "c",
        ts: "2026-11-30T23:59:02.000Z",
        site: "site_a",
        type: "engagement",
        durationMs: 10,
      }),
      message({
        eventId: "d",
        ts: "2026-11-30T23:59:03.000Z",
        site: "site_a",
        type: "identify",
        userId: "customer",
      }),
      message({ eventId: "e", ts: "2026-12-01T00:00:00.000Z", site: "site_a" }),
      message({ eventId: "f", ts: "2026-11-30T23:59:04.000Z", site: "site_b" }),
      {
        ...message({ eventId: "g", ts: "2026-11-30T23:59:05.000Z", site: "site_a" }),
        type: "revenue",
      } as unknown as QueueMessage,
    ]);

    expect(counts).toEqual([
      { siteId: "site_a", month: "2026-11", events: 4 },
      { siteId: "site_a", month: "2026-12", events: 1 },
      { siteId: "site_b", month: "2026-11", events: 1 },
    ]);
    expect(utcMonthKey(new Date("2027-01-01T00:00:00.000Z"))).toBe("2027-01");
  });

  it("ignores over-limit flags from earlier UTC months and applies the 10% grace strictly", () => {
    const now = new Date("2026-12-01T00:00:00.000Z");
    expect(isOverLimitForMonth(new Date("2026-11-30T23:59:59.000Z"), now)).toBe(false);
    expect(isOverLimitForMonth("2026-12-01T00:00:00.000Z", now)).toBe(true);
    expect(exceedsMonthlyLimit(11_000, 10_000)).toBe(false);
    expect(exceedsMonthlyLimit(11_001, 10_000)).toBe(true);
  });
});
