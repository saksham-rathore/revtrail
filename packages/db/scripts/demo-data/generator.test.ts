import { describe, expect, it } from "vitest";
import { generateDemoData, SOURCE_TARGETS, sourceForSession } from "./generator";

const fixedNow = new Date("2026-11-15T10:30:00.000Z");

function fingerprint(data: ReturnType<typeof generateDemoData>): number {
  let hash = 2166136261;
  const update = (value: unknown) => {
    const serialized = JSON.stringify(value);
    for (let index = 0; index < serialized.length; index += 1) {
      hash ^= serialized.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
  };
  for (const row of data.visitors) update(row);
  for (const row of data.sessions) update(row);
  for (const row of data.events) update(row);
  return hash >>> 0;
}

describe("demo analytics data", () => {
  it("is deterministic for a fixed seed and fixed now", () => {
    const options = { seed: 73, now: fixedNow };
    expect(fingerprint(generateDemoData(options))).toBe(fingerprint(generateDemoData(options)));
  }, 30_000);

  it("keeps session pageview counts and visitor references consistent", () => {
    const data = generateDemoData({ seed: 73, now: fixedNow });
    const pageviewsBySession = new Map<string, number>();
    const visitorIds = new Set(data.visitors.map((visitor) => visitor.visitorId));
    for (const event of data.events) {
      if (event.type === "pageview") {
        pageviewsBySession.set(event.sessionId, (pageviewsBySession.get(event.sessionId) ?? 0) + 1);
      }
    }

    for (const session of data.sessions) {
      expect(pageviewsBySession.get(session.sessionId) ?? 0).toBe(session.pageviews);
      expect(visitorIds.has(session.visitorId)).toBe(true);
    }
  });

  it("keeps bounce rate and session source mix close to their targets", () => {
    const data = generateDemoData({ seed: 73, now: fixedNow });
    const bounceRate =
      (data.sessions.filter((session) => session.pageviews === 1).length / data.sessions.length) *
      100;
    expect(Math.abs(bounceRate - 45)).toBeLessThan(5);

    const counts = new Map<string, number>();
    for (const session of data.sessions) {
      const source = sourceForSession(session);
      counts.set(source, (counts.get(source) ?? 0) + 1);
    }
    for (const [source, target] of Object.entries(SOURCE_TARGETS)) {
      const actual = ((counts.get(source) ?? 0) / data.sessions.length) * 100;
      expect(Math.abs(actual - target)).toBeLessThan(5);
    }
  });

  it("generates attributed payments, renewals, and roughly three percent refunds", () => {
    const data = generateDemoData({ seed: 73, now: fixedNow });
    const sessionsById = new Map(data.sessions.map((session) => [session.sessionId, session]));
    const revenue = data.events.filter((event) => event.type === "revenue");
    const payments = revenue.filter((event) => (event.revenueAmount ?? 0) > 0);
    const refunds = revenue.filter((event) => (event.revenueAmount ?? 0) < 0);
    const payingVisitors = new Set(payments.map((event) => event.visitorId));

    expect(payingVisitors.size / data.visitors.length).toBeCloseTo(0.025, 3);
    expect(refunds.length / payments.length).toBeCloseTo(0.03, 2);
    expect(new Set(revenue.map((event) => event.paymentId)).size).toBe(revenue.length);
    expect(revenue.every((event) => event.currency === "USD" && event.paymentId)).toBe(true);
    for (const event of revenue) {
      const session = sessionsById.get(event.sessionId);
      expect(session?.visitorId).toBe(event.visitorId);
      expect(event.ts.getTime()).toBeGreaterThanOrEqual(session?.startedAt.getTime() ?? Infinity);
      expect(event.ts.getTime()).toBeLessThanOrEqual(
        (session?.lastSeen.getTime() ?? -Infinity) + 5 * 60 * 1000,
      );

      const funnelPageview = data.events.find(
        (candidate) =>
          candidate.sessionId === event.sessionId &&
          candidate.type === "pageview" &&
          ["/pricing", "/signup", "/checkout"].includes(candidate.path) &&
          candidate.ts <= event.ts,
      );
      expect(funnelPageview).toBeDefined();
      if (!funnelPageview) continue;
      expect(event.ts.getTime() - funnelPageview.ts.getTime()).toBeLessThanOrEqual(3 * 60 * 1000);
      expect(event.ts.getTime()).toBeGreaterThan(funnelPageview.ts.getTime());
    }

    for (const refund of refunds) {
      expect(refund.name).toBe("refund");
      expect(refund.revenueAmount).toBeLessThan(0);
      const originalPaymentId = refund.props?.originalPaymentId;
      expect(typeof originalPaymentId).toBe("string");
      const original = payments.find((payment) => payment.paymentId === originalPaymentId);
      expect(original).toBeDefined();
      if (!original) continue;
      expect(refund.ts.getTime()).toBeGreaterThan(original.ts.getTime());
      expect(refund.ts.getTime() - original.ts.getTime()).toBeLessThanOrEqual(
        10 * 24 * 60 * 60 * 1000,
      );
      expect(refund.ts.getTime() - original.ts.getTime()).toBeGreaterThanOrEqual(
        24 * 60 * 60 * 1000,
      );
    }

    const paymentCountByVisitor = new Map<string, number>();
    for (const event of payments) {
      paymentCountByVisitor.set(
        event.visitorId,
        (paymentCountByVisitor.get(event.visitorId) ?? 0) + 1,
      );
    }
    expect([...paymentCountByVisitor.values()].some((count) => count > 1)).toBe(true);
  });

  it("keeps live activity pageview-heavy with a realistic visitor count", () => {
    const data = generateDemoData({ seed: 73, now: fixedNow });
    const cutoff = fixedNow.getTime() - 30 * 60 * 1000;
    const liveEvents = data.events.filter(
      (event) => event.ts.getTime() >= cutoff && event.ts <= fixedNow,
    );
    const liveVisitors = new Set(liveEvents.map((event) => event.visitorId));
    const pageviews = liveEvents.filter((event) => event.type === "pageview").length;
    const revenue = liveEvents.filter((event) => event.type === "revenue").length;

    expect(liveVisitors.size).toBeGreaterThanOrEqual(25);
    expect(liveVisitors.size).toBeLessThanOrEqual(40);
    expect(revenue).toBeLessThanOrEqual(2);
    expect(pageviews).toBeGreaterThan(5 * revenue);
  });

  it("weights newsletter, Hacker News, and Google visitors above social sources", () => {
    const data = generateDemoData({ seed: 73, now: fixedNow });
    const sessionByVisitor = new Map<string, (typeof data.sessions)[number]>();
    for (const session of data.sessions) {
      const current = sessionByVisitor.get(session.visitorId);
      if (!current || session.startedAt < current.startedAt)
        sessionByVisitor.set(session.visitorId, session);
    }
    const payingVisitors = new Set(
      data.events
        .filter((event) => event.type === "revenue" && (event.revenueAmount ?? 0) > 0)
        .map((event) => event.visitorId),
    );
    const conversionByGroup = {
      highIntent: { visitors: 0, paying: 0 },
      social: { visitors: 0, paying: 0 },
    };

    for (const visitor of data.visitors) {
      const session = sessionByVisitor.get(visitor.visitorId);
      if (!session) continue;
      const source = sourceForSession(session);
      const group =
        source === "newsletter" ||
        source === "hacker_news" ||
        source === "google" ||
        source === "google_ads"
          ? conversionByGroup.highIntent
          : source === "x" ||
              source === "reddit" ||
              source === "linkedin" ||
              source === "product_hunt"
            ? conversionByGroup.social
            : null;
      if (!group) continue;
      group.visitors += 1;
      if (payingVisitors.has(visitor.visitorId)) group.paying += 1;
    }

    const highIntentRate =
      conversionByGroup.highIntent.paying / conversionByGroup.highIntent.visitors;
    const socialRate = conversionByGroup.social.paying / conversionByGroup.social.visitors;
    expect(highIntentRate).toBeGreaterThan(socialRate);
  });
});
