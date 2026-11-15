import { describe, expect, it } from "vitest";
import { deserializeCachedSite } from "./sites";

describe("tracker site cache decoding", () => {
  it("restores the over-limit timestamp as a Date", () => {
    const overLimitAt = new Date("2026-11-04T12:00:00.000Z");

    expect(
      deserializeCachedSite({
        id: "site_demo",
        domain: "myapp.com",
        overLimitAt: overLimitAt.toISOString(),
      }),
    ).toEqual({ id: "site_demo", domain: "myapp.com", overLimitAt });
  });

  it("treats uncapped sites as having no limit timestamp", () => {
    expect(
      deserializeCachedSite({ id: "site_demo", domain: "myapp.com", overLimitAt: null }),
    ).toEqual({
      id: "site_demo",
      domain: "myapp.com",
      overLimitAt: null,
    });
  });

  it("rejects malformed cache entries so callers can read the database", () => {
    expect(() =>
      deserializeCachedSite({ id: "site_demo", domain: "myapp.com", overLimitAt: "bad" }),
    ).toThrow("Cached site has an invalid limit date.");
  });
});
