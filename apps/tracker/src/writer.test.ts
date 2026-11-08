import { describe, expect, it } from "vitest";
import type { QueueMessage } from "./schema";
import { groupBatch } from "./writer";

function makeMessage(overrides: Partial<QueueMessage> & Pick<QueueMessage, "eventId" | "ts" | "site" | "sessionId" | "visitorId">): QueueMessage {
  return {
    type: "pageview",
    hostname: "myapp.com",
    path: "/",
    screenWidth: 1440,
    device: "desktop",
    ...overrides,
  };
}

describe("queue batch grouping", () => {
  it("groups pageviews into sessions and first touch into visitors", () => {
    const grouped = groupBatch([
      makeMessage({
        eventId: "00000000-0000-4000-8000-000000000003",
        ts: "2026-11-15T10:02:00.000Z",
        site: "site_a",
        sessionId: "session_a",
        visitorId: "visitor_a",
        path: "/last",
      }),
      makeMessage({
        eventId: "00000000-0000-4000-8000-000000000001",
        ts: "2026-11-15T10:00:00.000Z",
        site: "site_a",
        sessionId: "session_a",
        visitorId: "visitor_a",
        path: "/first",
        referrer: "https://www.google.com/search",
        referrerHost: "google.com",
        utm: { source: "newsletter", medium: "email", campaign: "launch" },
      }),
      makeMessage({
        eventId: "00000000-0000-4000-8000-000000000002",
        ts: "2026-11-15T10:01:00.000Z",
        site: "site_a",
        sessionId: "session_a",
        visitorId: "visitor_a",
        type: "custom",
        name: "signup",
        path: "/form",
      }),
      makeMessage({
        eventId: "00000000-0000-4000-8000-000000000004",
        ts: "2026-11-15T10:03:00.000Z",
        site: "site_a",
        sessionId: "session_b",
        visitorId: "visitor_a",
        type: "identify",
        path: "/account",
        userId: "user_123",
      }),
      makeMessage({
        eventId: "00000000-0000-4000-8000-000000000005",
        ts: "2026-11-15T10:04:00.000Z",
        site: "site_b",
        sessionId: "session_a",
        visitorId: "visitor_a",
        path: "/other-site",
      }),
    ]);

    expect(grouped.sessions).toHaveLength(3);
    const firstSession = grouped.sessions.find((session) => session.siteId === "site_a" && session.sessionId === "session_a");
    expect(firstSession).toMatchObject({
      entryPath: "/first",
      exitPath: "/last",
      pageviews: 2,
      referrerHost: "google.com",
      utmSource: "newsletter",
    });

    expect(grouped.visitors).toHaveLength(2);
    expect(grouped.visitors.find((visitor) => visitor.siteId === "site_a")).toMatchObject({
      visitorId: "visitor_a",
      userId: "user_123",
      firstReferrerHost: "google.com",
      firstUtmSource: "newsletter",
      firstUtmMedium: "email",
      firstUtmCampaign: "launch",
    });
  });
});
