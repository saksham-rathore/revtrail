import { formatMoney } from "@/components/dashboard/sources/format";
import { ActionLink, Badge, EmptyState, Intro, LinkTabs } from "@/components/dashboard/ui";
import type { DateRange, DateRangeKey } from "@/lib/date-range";
import type { RevenueDashboardData, RevenueTouch } from "@/lib/queries/revenue";
import { RevenueChart } from "./revenue-chart";
import { type KpiInput, ListPanel, PaymentsPanel, RevenueKpis } from "./revenue-panels";
import { sourceRow } from "./revenue-rows";
import styles from "./revenue-view.module.css";

type RevenueSite = { id: string; name: string; domain: string };

const RECENT_LIMIT = 20;

export function RevenueView({
  site,
  range,
  rangeKey,
  touch,
  data,
  routeBasePath,
}: {
  site: RevenueSite;
  range: DateRange;
  rangeKey: DateRangeKey;
  touch: RevenueTouch;
  data: RevenueDashboardData;
  routeBasePath?: string;
}) {
  const siteBase = routeBasePath ?? `/dashboard/${site.id}`;
  const basePath = `${siteBase}/revenue`;
  const settingsHref = `${siteBase}/settings`;
  const otherCurrencies = data.currencies.filter(
    (item) => item.currency !== data.currency && item.events > 0,
  );

  return (
    <div className={styles.page}>
      <Intro
        title="Revenue"
        aside={data.currency ? <Badge>Amounts in {data.currency}</Badge> : undefined}
      >
        Payments attributed to visitors on {site.domain} · {range.label}
      </Intro>

      {!data.hasRevenue ? (
        <EmptyState
          icon={<DollarIcon />}
          title="No revenue data yet"
          action={<ActionLink href={settingsHref}>Connect Dodo Payments</ActionLink>}
        >
          Connect your Dodo webhook to see revenue, paying customers, and the sources that led to
          each payment.
        </EmptyState>
      ) : (
        <>
          <RevenueKpis kpis={buildKpis(data)} currency={data.currency} />

          {otherCurrencies.length > 0 && (
            <p className={styles.currencyNote}>
              KPIs use {data.currency}. Other currencies in this range:{" "}
              {otherCurrencies
                .map((item) => `${item.currency} ${formatMoney(item.current, item.currency)}`)
                .join(" · ")}
              . No currency conversion is applied.
            </p>
          )}

          <RevenueChart series={data.series} currency={data.currency} rangeLabel={range.label} />

          <div className={styles.grid}>
            <ListPanel
              label="Revenue by source"
              order={2}
              toolbar={
                <>
                  <span className={styles.panelTitle}>
                    Revenue by source
                    <span>Compare the first visit with the session that led to payment</span>
                  </span>
                  <LinkTabs
                    label="Revenue attribution model"
                    current={touch}
                    tabs={(["first", "last"] as const).map((model) => ({
                      key: model,
                      label: model === "first" ? "First touch" : "Last touch",
                      href: `${basePath}?${new URLSearchParams({ range: rangeKey, touch: model }).toString()}`,
                    }))}
                  />
                </>
              }
              variant="money"
              columns={[{ label: "Revenue" }, { label: "Paying" }]}
              empty="No source attribution is available yet."
              items={(() => {
                const max = Math.max(...data.sources.map((item) => item.revenue), 0);
                return data.sources.map((item) => sourceRow(item, max, data.currency));
              })()}
            />
            <ListPanel
              label="Top landing pages"
              order={3}
              toolbar={
                <span className={styles.panelTitle}>
                  Top landing pages
                  <span>Revenue tied to each paying session’s entry page</span>
                </span>
              }
              variant="pages"
              columns={[{ label: "Revenue" }, { label: "Paying" }]}
              empty="No landing page data yet."
              items={(() => {
                const max = Math.max(...data.landingPages.map((page) => page.revenue), 0);
                return data.landingPages.map((page) => ({
                  key: page.path,
                  label: page.path,
                  share: max > 0 ? Math.max(0, page.revenue) / max : 0,
                  cells: [
                    formatMoney(page.revenue, data.currency),
                    new Intl.NumberFormat("en-US").format(page.payingCustomers),
                  ],
                }));
              })()}
            />
          </div>

          <PaymentsPanel payments={data.recentPayments} order={4} />
        </>
      )}
    </div>
  );
}

function buildKpis(data: RevenueDashboardData): KpiInput[] {
  const refunds = data.recentPayments.filter(
    (payment) => payment.kind === "refund" && payment.currency === data.currency,
  );
  const refundTotal = refunds.reduce((total, payment) => total + Math.abs(payment.amount), 0);
  const sampled = data.recentPayments.length >= RECENT_LIMIT;
  return [
    {
      key: "net",
      label: "Net revenue",
      definition: "Payments minus refunds attributed to visitors in this date range.",
      kind: "money",
      metric: data.revenue,
    },
    {
      key: "customers",
      label: "Paying customers",
      definition: "Unique customers with a payment in this date range.",
      kind: "integer",
      metric: data.payingCustomers,
    },
    {
      key: "conversion",
      label: "Conversion",
      definition: "Paying customers divided by unique visitors in this date range.",
      kind: "percent",
      metric: data.conversionRate,
    },
    {
      key: "per-customer",
      label: "Revenue / customer",
      definition: "Net revenue divided by paying customers in this date range.",
      kind: "money",
      metric: data.averageRevenuePerCustomer,
    },
    {
      key: "refunds",
      label: "Recent refunds",
      definition: sampled
        ? `Refunds among the ${RECENT_LIMIT} most recent payment events in this range, so older refunds may not be counted.`
        : "Refunds issued in this date range.",
      kind: "money",
      value: refundTotal,
      note:
        refunds.length === 0
          ? sampled
            ? `None in latest ${RECENT_LIMIT}`
            : "No refunds"
          : `${refunds.length} refunded`,
    },
  ];
}

function DollarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3v18M16.5 7.5c-.8-1.6-2.4-2.5-4.5-2.5-2.6 0-4.5 1.3-4.5 3.4 0 4.5 9 2.2 9 6.9 0 2.1-2 3.7-4.5 3.7-2.2 0-3.8-.9-4.7-2.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
