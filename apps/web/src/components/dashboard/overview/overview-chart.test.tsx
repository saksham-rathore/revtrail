import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { OverviewChart, paymentMarkerKey } from "@/components/dashboard/overview/overview-chart";
import type { OverviewKpis, OverviewSeriesPoint } from "@/lib/queries/overview";

const kpis: OverviewKpis = {
  visitors: { current: 10, previous: 8 },
  pageviews: { current: 20, previous: 16 },
  sessions: { current: 9, previous: 7 },
  bounceRate: { current: 0.2, previous: 0.25 },
  avgDuration: { current: 30_000, previous: 25_000 },
  revenue: { current: 500, previous: 300 },
  revenuePerVisitor: { current: 50, previous: 37.5 },
  revenueCurrency: "USD",
};

const series: OverviewSeriesPoint[] = [
  {
    timestamp: "2026-11-15T00:00:00.000Z",
    label: "Nov 15",
    visitors: 10,
    previousVisitors: 8,
    pageviews: 20,
    previousPageviews: 16,
    sessions: 9,
    previousSessions: 7,
    bounceRate: 0.2,
    previousBounceRate: 0.25,
    avgDuration: 30_000,
    previousAvgDuration: 25_000,
    revenue: 500,
    previousRevenue: 300,
    payments: 1,
    previousPayments: 0,
    topSource: "Search",
  },
];

describe("OverviewChart", () => {
  it("keeps payment marker keys stable when rendered again with equal data", () => {
    const props = { kpis, series, bucket: "day" as const, includesToday: false, currency: "USD" };
    const first = renderToStaticMarkup(<OverviewChart {...props} />);
    const second = renderToStaticMarkup(<OverviewChart {...props} />);
    expect(first).toContain("Traffic and revenue over time");
    expect(second).toContain("Traffic and revenue over time");
    expect(paymentMarkerKey({ label: "Nov 15" })).toBe(paymentMarkerKey({ label: "Nov 15" }));
    expect(paymentMarkerKey({ label: "Nov 15" })).toBe("payment-Nov 15");
  });
});
