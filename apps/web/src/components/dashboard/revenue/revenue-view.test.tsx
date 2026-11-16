import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RevenueView } from "@/components/dashboard/revenue/revenue-view";
import type { DateRange } from "@/lib/date-range";
import type { RevenueDashboardData } from "@/lib/queries/revenue";

const range: DateRange = {
  from: new Date("2026-11-09T00:00:00.000Z"),
  to: new Date("2026-11-16T00:00:00.000Z"),
  prevFrom: new Date("2026-11-02T00:00:00.000Z"),
  prevTo: new Date("2026-11-09T00:00:00.000Z"),
  label: "Last 7 days",
  bucket: "day",
};

const data: RevenueDashboardData = {
  hasRevenue: true,
  currency: "USD",
  currencies: [
    { currency: "USD", current: 1_000, previous: 800, events: 2 },
    { currency: "EUR", current: 300, previous: 0, events: 1 },
  ],
  visitors: { current: 12, previous: 10, change: 20 },
  revenue: { current: 1_000, previous: 800, change: 25 },
  payingCustomers: { current: 2, previous: 1, change: 100 },
  conversionRate: { current: 1 / 6, previous: 0.1, change: 67 },
  averageRevenuePerCustomer: { current: 500, previous: 800, change: -38 },
  series: [
    {
      day: "2026-11-10",
      timestamp: "2026-11-10T00:00:00.000Z",
      label: "Nov 10",
      revenue: 1_000,
    },
  ],
  sources: [{ channel: "Paid", referrer: "linkedin.com", revenue: 1_000, payingCustomers: 2 }],
  landingPages: [{ path: "/pricing", revenue: 1_000, payingCustomers: 2 }],
  recentPayments: [
    {
      paymentId: "pay_1",
      amount: 1_000,
      currency: "USD",
      kind: "payment",
      channel: "Paid",
      referrer: "linkedin.com",
      country: "US",
      occurredAt: new Date("2026-11-10T09:00:00.000Z"),
    },
    {
      paymentId: "refund:refund_1",
      amount: -200,
      currency: "USD",
      kind: "refund",
      channel: "Paid",
      referrer: "linkedin.com",
      country: "US",
      occurredAt: new Date("2026-11-10T10:00:00.000Z"),
    },
  ],
};

describe("RevenueView", () => {
  it("renders the KPI summary, currency note, attribution switch, and payment details", () => {
    const html = renderToStaticMarkup(
      <RevenueView
        site={{ id: "site_revenue", name: "Example", domain: "example.test" }}
        range={range}
        rangeKey="7d"
        touch="last"
        data={data}
      />,
    );

    expect(html).toContain("Net revenue");
    expect(html).toContain("Paying customers");
    expect(html).toContain("No currency conversion is applied");
    expect(html).toContain('href="/dashboard/site_revenue/revenue?range=7d&amp;touch=first"');
    expect(html).toContain("linkedin.com");
    expect(html).toContain("Top landing pages");
    expect(html).toContain("Refund");
    expect(html).not.toContain("Connect Dodo Payments</a>");
  });

  it("shows a Dodo connection link when the selected period has no revenue", () => {
    const html = renderToStaticMarkup(
      <RevenueView
        site={{ id: "site_revenue", name: "Example", domain: "example.test" }}
        range={range}
        rangeKey="7d"
        touch="last"
        data={{ ...data, hasRevenue: false }}
      />,
    );

    expect(html).toContain("No revenue data yet");
    expect(html).toContain('href="/dashboard/site_revenue/settings"');
    expect(html).toContain("Connect Dodo Payments");
  });
});
