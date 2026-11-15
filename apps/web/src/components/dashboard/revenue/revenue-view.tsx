import Link from "next/link";
import type { DateRange, DateRangeKey } from "@/lib/date-range";
import type {
  RevenueDashboardData,
  RevenueMetric,
  RevenueSeriesPoint,
  RevenueTouch,
} from "@/lib/queries/revenue";
import styles from "./revenue-view.module.css";

type RevenueSite = { id: string; name: string; domain: string };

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
      <header className={styles.heading}>
        <div>
          <h2>Revenue</h2>
          <p>
            Payments attributed to visitors on {site.domain} · {range.label}
          </p>
        </div>
        {data.currency && <span className={styles.currencyLabel}>Amounts in {data.currency}</span>}
      </header>

      {!data.hasRevenue ? (
        <section className={styles.emptyState}>
          <h3>No revenue data yet</h3>
          <p>
            Connect your Dodo webhook to see revenue, paying customers, and the sources that led to
            each payment.
          </p>
          <Link className={styles.primaryLink} href={settingsHref}>
            Connect Dodo Payments <span aria-hidden="true">→</span>
          </Link>
        </section>
      ) : (
        <>
          <section className={styles.metrics} aria-label="Revenue summary">
            <Metric
              label="Net revenue"
              value={formatMoney(data.revenue.current, data.currency)}
              metric={data.revenue}
            />
            <Metric
              label="Paying customers"
              value={formatNumber(data.payingCustomers.current)}
              metric={data.payingCustomers}
            />
            <Metric
              label="Conversion rate"
              value={formatPercent(data.conversionRate.current)}
              metric={data.conversionRate}
            />
            <Metric
              label="Avg. revenue per paying customer"
              value={formatMoney(data.averageRevenuePerCustomer.current, data.currency)}
              metric={data.averageRevenuePerCustomer}
            />
          </section>

          {otherCurrencies.length > 0 && (
            <p className={styles.currencyNote}>
              KPIs use {data.currency}. Other currencies in this range:{" "}
              {otherCurrencies
                .map((item) => `${item.currency} ${formatMoney(item.current, item.currency)}`)
                .join(" · ")}
              . No currency conversion is applied.
            </p>
          )}

          <section className={styles.panel} aria-labelledby="daily-revenue-title">
            <div className={styles.panelHeader}>
              <div>
                <h3 id="daily-revenue-title">Daily net revenue</h3>
                <p>
                  {range.label}
                  {data.currency ? ` · ${data.currency}` : ""}
                </p>
              </div>
            </div>
            <RevenueChart series={data.series} currency={data.currency} />
          </section>

          <section className={styles.panel} aria-labelledby="revenue-sources-title">
            <div className={styles.panelHeader}>
              <div>
                <h3 id="revenue-sources-title">Revenue by source</h3>
                <p>Compare the first visit with the session that led to payment.</p>
              </div>
              <nav className={styles.touchToggle} aria-label="Revenue attribution model">
                {(["first", "last"] as const).map((model) => (
                  <Link
                    key={model}
                    href={`${basePath}?${new URLSearchParams({ range: rangeKey, touch: model }).toString()}`}
                    className={styles.touchLink}
                    aria-current={touch === model ? "page" : undefined}
                  >
                    {model === "first" ? "First touch" : "Last touch"}
                  </Link>
                ))}
              </nav>
            </div>
            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Channel</th>
                    <th scope="col">Referrer</th>
                    <th scope="col">Revenue</th>
                    <th scope="col">Paying customers</th>
                  </tr>
                </thead>
                <tbody>
                  {data.sources.map((source) => (
                    <tr key={`${source.channel}:${source.referrer}`}>
                      <th scope="row">{source.channel}</th>
                      <td>{source.referrer}</td>
                      <td>{formatMoney(source.revenue, data.currency)}</td>
                      <td>{formatNumber(source.payingCustomers)}</td>
                    </tr>
                  ))}
                  {data.sources.length === 0 && (
                    <tr>
                      <td className={styles.noRows} colSpan={4}>
                        No source attribution is available yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <div className={styles.lowerGrid}>
            <section className={styles.panel} aria-labelledby="landing-revenue-title">
              <div className={styles.panelHeader}>
                <div>
                  <h3 id="landing-revenue-title">Top landing pages</h3>
                  <p>Revenue tied to each paying session’s entry page.</p>
                </div>
              </div>
              <div className={styles.tableScroll}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th scope="col">Landing page</th>
                      <th scope="col">Revenue</th>
                      <th scope="col">Paying customers</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.landingPages.map((page) => (
                      <tr key={page.path}>
                        <th scope="row" className={styles.pathCell}>
                          {page.path}
                        </th>
                        <td>{formatMoney(page.revenue, data.currency)}</td>
                        <td>{formatNumber(page.payingCustomers)}</td>
                      </tr>
                    ))}
                    {data.landingPages.length === 0 && (
                      <tr>
                        <td className={styles.noRows} colSpan={3}>
                          No landing page data yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className={styles.panel} aria-labelledby="recent-payments-title">
              <div className={styles.panelHeader}>
                <div>
                  <h3 id="recent-payments-title">Recent payments</h3>
                  <p>Payments and refunds in this date range.</p>
                </div>
              </div>
              <div className={styles.tableScroll}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th scope="col">Amount</th>
                      <th scope="col">Source</th>
                      <th scope="col">Country</th>
                      <th scope="col">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentPayments.map((payment) => (
                      <tr key={payment.paymentId}>
                        <th scope="row" className={styles.amountCell}>
                          {payment.kind === "refund" && (
                            <span className={styles.refundTag}>Refund</span>
                          )}
                          {formatMoney(payment.amount, payment.currency)}
                        </th>
                        <td>
                          {payment.channel} · {payment.referrer}
                        </td>
                        <td>{payment.country ?? "—"}</td>
                        <td>{formatDate(payment.occurredAt)}</td>
                      </tr>
                    ))}
                    {data.recentPayments.length === 0 && (
                      <tr>
                        <td className={styles.noRows} colSpan={4}>
                          No payments in this date range.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

function Metric({ label, value, metric }: { label: string; value: string; metric: RevenueMetric }) {
  const change = metric.change;
  const changeClass =
    change === null || change === 0
      ? styles.changeNeutral
      : change > 0
        ? styles.changePositive
        : styles.changeNegative;
  return (
    <article className={styles.metric}>
      <span className={styles.metricLabel}>{label}</span>
      <strong className={styles.metricValue}>{value}</strong>
      <span className={changeClass}>
        {formatChange(change)} <span className={styles.metricCaption}>vs previous period</span>
      </span>
    </article>
  );
}

function RevenueChart({
  series,
  currency,
}: {
  series: RevenueSeriesPoint[];
  currency: string | null;
}) {
  if (series.length === 0)
    return <p className={styles.noChartData}>No daily revenue in this date range.</p>;

  const width = 960;
  const height = 220;
  const left = 12;
  const right = 12;
  const top = 12;
  const plotHeight = 154;
  const plotWidth = width - left - right;
  const values = series.map((point) => point.revenue);
  const maximum = Math.max(0, ...values);
  const minimum = Math.min(0, ...values);
  const span = maximum - minimum || 1;
  const baseline = top + (maximum / span) * plotHeight;
  const step = plotWidth / series.length;
  const barWidth = Math.max(2, Math.min(18, step * 0.64));
  const labelEvery = Math.max(1, Math.ceil(series.length / 8));

  return (
    <div className={styles.chartWrap}>
      <svg
        className={styles.chart}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Daily net revenue in ${currency ?? "the selected currency"}`}
      >
        <line
          x1={left}
          x2={width - right}
          y1={baseline}
          y2={baseline}
          className={styles.chartBaseline}
        />
        {series.map((point, index) => {
          const x = left + step * index + (step - barWidth) / 2;
          const valueY = top + ((maximum - point.revenue) / span) * plotHeight;
          const y = Math.min(baseline, valueY);
          const barHeight = Math.max(1, Math.abs(baseline - valueY));
          const showLabel = index % labelEvery === 0 || index === series.length - 1;
          return (
            <g key={point.day}>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                rx="2"
                className={point.revenue < 0 ? styles.negativeBar : styles.bar}
              >
                <title>{`${point.label}: ${formatMoney(point.revenue, currency)}`}</title>
              </rect>
              {showLabel && (
                <text
                  x={left + step * index + step / 2}
                  y={height - 12}
                  textAnchor="middle"
                  className={styles.axisLabel}
                >
                  {point.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function formatMoney(amount: number, currency: string | null) {
  if (!currency) return "—";
  try {
    const formatter = new Intl.NumberFormat(undefined, { style: "currency", currency });
    const fractionDigits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
    return formatter.format(amount / 10 ** fractionDigits);
  } catch {
    return `${amount} ${currency}`;
  }
}

function formatNumber(value: number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(value);
}

function formatPercent(value: number) {
  return `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(value * 100)}%`;
}

function formatChange(change: number | null) {
  if (change === null) return "New";
  return `${change > 0 ? "+" : ""}${change}%`;
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(
    value,
  );
}
