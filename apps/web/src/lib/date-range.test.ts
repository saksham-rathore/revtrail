import { describe, expect, it } from "vitest";
import { getDateRange, parseDateRange } from "@/lib/date-range";

describe("date range", () => {
  it("defaults unknown ranges to the last seven days", () => {
    expect(parseDateRange("month")).toBe("7d");
    expect(parseDateRange(undefined)).toBe("7d");
  });

  it("uses the site's local calendar day for today", () => {
    const now = new Date("2026-06-10T15:30:00.000Z");
    const range = getDateRange("today", "Asia/Kolkata", now);
    expect(range.from.toISOString()).toBe("2026-06-09T18:30:00.000Z");
    expect(range.to).toBe(now);
    expect(range.bucket).toBe("hour");
  });

  it("keeps calendar day boundaries across the spring DST change", () => {
    const now = new Date("2026-03-09T16:00:00.000Z");
    const range = getDateRange("yesterday", "America/New_York", now);
    expect(range.from.toISOString()).toBe("2026-03-08T05:00:00.000Z");
    expect(range.to.toISOString()).toBe("2026-03-09T04:00:00.000Z");
    expect(range.to.getTime() - range.from.getTime()).toBe(23 * 60 * 60 * 1000);
  });

  it("measures multi-day ranges by local calendar boundaries across DST", () => {
    const now = new Date("2026-03-09T16:00:00.000Z");
    const range = getDateRange("7d", "America/New_York", now);
    expect(range.from.toISOString()).toBe("2026-03-03T05:00:00.000Z");
    expect(range.to.toISOString()).toBe("2026-03-10T04:00:00.000Z");
    expect(range.prevTo).toEqual(range.from);
    expect(range.to.getTime() - range.from.getTime()).toBe(167 * 60 * 60 * 1000);
  });
});
