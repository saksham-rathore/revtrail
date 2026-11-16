import { describe, expect, it } from "vitest";
import {
  fillPageviewMinutes,
  flagEmoji,
  mapRealtimeEventType,
  normalizeRealtimeEvent,
} from "@/lib/queries/realtime";

describe("realtime helpers", () => {
  it("fills missing pageview minutes with zeroes", () => {
    const now = new Date("2026-11-15T10:00:42.000Z");
    const points = fillPageviewMinutes(now, [
      { minuteMs: Date.parse("2026-11-15T09:31:00.000Z"), count: 3 },
      { minuteMs: Date.parse("2026-11-15T10:00:00.000Z"), count: 2 },
    ]);

    expect(points).toHaveLength(30);
    expect(points[0]).toMatchObject({ minuteMs: Date.parse("2026-11-15T09:31:00.000Z"), count: 3 });
    expect(points[1]?.count).toBe(0);
    expect(points[29]?.count).toBe(2);
  });

  it("returns an emoji flag from a valid ISO country code", () => {
    expect(flagEmoji("us")).toBe("🇺🇸");
    expect(flagEmoji("XX")).toBe("🇽🇽");
    expect(flagEmoji(null)).toBe("🌐");
  });

  it("preserves pageview and revenue event types from the realtime loader", () => {
    expect(mapRealtimeEventType("pageview")).toBe("pageview");
    expect(mapRealtimeEventType("revenue")).toBe("revenue");
    expect(mapRealtimeEventType("unknown-type")).toBe("other");
  });

  it("keeps refund amounts and currency on realtime events", () => {
    expect(
      normalizeRealtimeEvent({
        id: "refund-1",
        type: "revenue",
        path: "/checkout",
        name: "refund",
        amount: "-2900",
        currency: "USD ",
        ts: "2026-11-15T10:00:00.000Z",
        country: "US",
        device: "desktop",
        browser: "Chrome",
      }),
    ).toMatchObject({
      type: "revenue",
      name: "refund",
      amount: -2900,
      currency: "USD",
    });
  });
});
