import { describe, expect, it } from "vitest";
import { trailPayloadSchema } from "./schema";

const goodPayload = {
  site: "site_demo",
  type: "pageview",
  hostname: "myapp.com",
  path: "/pricing",
  visitorId: "visitor-demo",
  sessionId: "session-demo",
  screenWidth: 1440,
};

describe("trail payload schema", () => {
  it("accepts a valid payload and strips unknown keys", () => {
    const parsed = trailPayloadSchema.safeParse({ ...goodPayload, notInContract: "ignored" });

    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data).not.toHaveProperty("notInContract");
  });

  it("rejects values over the contract limits", () => {
    expect(
      trailPayloadSchema.safeParse({ ...goodPayload, path: `/${"x".repeat(512)}` }).success,
    ).toBe(false);
    expect(trailPayloadSchema.safeParse({ ...goodPayload, title: "x".repeat(201) }).success).toBe(
      false,
    );
  });

  it("rejects query strings, hashes, and same-host referrers", () => {
    expect(
      trailPayloadSchema.safeParse({ ...goodPayload, referrer: "https://other.com/path?secret=1" })
        .success,
    ).toBe(false);
    expect(
      trailPayloadSchema.safeParse({ ...goodPayload, referrer: "https://other.com/path#section" })
        .success,
    ).toBe(false);
    expect(
      trailPayloadSchema.safeParse({ ...goodPayload, referrer: "https://myapp.com/previous" })
        .success,
    ).toBe(false);
  });

  it("rejects an unknown event type", () => {
    expect(trailPayloadSchema.safeParse({ ...goodPayload, type: "purchase" }).success).toBe(false);
  });

  it("rejects an invalid custom event name", () => {
    expect(
      trailPayloadSchema.safeParse({ ...goodPayload, type: "custom", name: "checkout<script>" })
        .success,
    ).toBe(false);
  });
});
