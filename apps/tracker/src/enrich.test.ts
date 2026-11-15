import { describe, expect, it } from "vitest";
import { applyClickAttribution, enrichPayload } from "./enrich";
import { trailPayloadSchema } from "./schema";

const pageview = trailPayloadSchema.parse({
  site: "site_demo",
  type: "pageview",
  hostname: "myapp.com",
  path: "/pricing",
  visitorId: "visitor-demo",
  sessionId: "session-demo",
  screenWidth: 900,
  clickId: "gclid",
});

describe("request enrichment", () => {
  it("maps a click ID to source and medium when there are no UTMs", () => {
    expect(applyClickAttribution(pageview).utm).toEqual({ source: "google", medium: "cpc" });
  });

  it("adds parsed geo and device fields without retaining the user agent", () => {
    const enriched = enrichPayload(pageview, "Mozilla/5.0 Chrome/123.0", {
      country: "us",
      region: "California",
      city: "San Francisco",
    });

    expect(enriched.country).toBe("US");
    expect(enriched.region).toBe("California");
    expect(enriched.city).toBe("San Francisco");
    expect(enriched.device).toBe("tablet");
    expect(enriched.browser).toBeDefined();
    expect(enriched).not.toHaveProperty("userAgent");
  });

  it("sets unavailable proxied geo to null instead of using the proxy edge location", () => {
    const enriched = enrichPayload(
      pageview,
      "Mozilla/5.0 Chrome/123.0",
      { country: "US", region: "California", city: "San Francisco" },
      {},
    );

    expect(enriched).toMatchObject({ country: null, region: null, city: null });
  });

  it("validates and sanitizes proxied geo hints", () => {
    const enriched = enrichPayload(pageview, "Mozilla/5.0 Chrome/123.0", undefined, {
      country: "usa",
      region: " North\nDistrict\u0000 ",
      city: "x".repeat(81),
    });

    expect(enriched).toMatchObject({ country: null, region: "NorthDistrict", city: null });
  });
});
