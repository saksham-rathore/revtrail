"use client";

import NumberFlow, { usePrefersReducedMotion } from "@number-flow/react";
import { memo, useMemo, useRef, useState } from "react";
import {
  Area,
  ComposedChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { KpiCard, KpiRow } from "@/components/dashboard/ui";
import type { DateBucket } from "@/lib/date-range";
import type { OverviewKpis, OverviewMetric, OverviewSeriesPoint } from "@/lib/queries/overview";
import { formatPercentChange, percentChange } from "@/lib/sources";
import styles from "./overview.module.css";

const METRICS: {
  key: OverviewMetric;
  label: string;
  definition: string;
}[] = [
  {
    key: "visitors",
    label: "Visitors",
    definition:
      "Unique visitors with a session that started in this date range, deduplicated by visitor ID.",
  },
  {
    key: "pageviews",
    label: "Page views",
    definition: "Pageview events recorded in this date range.",
  },
  {
    key: "bounceRate",
    label: "Bounce rate",
    definition: "Sessions with one or zero pageviews divided by all sessions in this date range.",
  },
  {
    key: "avgDuration",
    label: "Avg. time",
    definition:
      "Average duration for sessions with more than one pageview, calculated as last seen minus session start. Bounced sessions are excluded.",
  },
  {
    key: "revenue",
    label: "Revenue",
    definition: "Net attributed revenue from payments minus refunds recorded in this date range.",
  },
  {
    key: "revenuePerVisitor",
    label: "Revenue per visitor",
    definition: "Net attributed revenue divided by unique visitors in this date range.",
  },
];

type ChartDatum = {
  label: string;
  current: number;
  chartCurrent: number | null;
  previous: number;
  revenue: number;
  previousRevenue: number;
  payments: number;
  previousPayments: number;
  topSource: string | null;
};

export const OverviewChart = memo(function OverviewChart({
  kpis,
  series,
  bucket,
  includesToday,
  currency,
}: {
  kpis: OverviewKpis;
  series: OverviewSeriesPoint[];
  bucket: DateBucket;
  includesToday: boolean;
  currency: string | null;
}) {
  const [metric, setMetric] = useState<OverviewMetric>("visitors");
  const prefersReducedMotion = usePrefersReducedMotion();
  const hasRendered = useRef(false);
  const animateChart = !hasRendered.current && !prefersReducedMotion;
  hasRendered.current = true;
  const selected = METRICS.find((item) => item.key === metric);
  const chartData = useMemo<ChartDatum[]>(
    () =>
      series.map((point, index) => ({
        label: point.label,
        current: seriesMetric(point, metric, false),
        chartCurrent:
          includesToday && index === series.length - 1 ? null : seriesMetric(point, metric, false),
        previous: seriesMetric(point, metric, true),
        revenue: point.revenue,
        previousRevenue: point.previousRevenue,
        payments: point.payments,
        previousPayments: point.previousPayments,
        topSource: point.topSource,
      })),
    [metric, series, includesToday],
  );
  const paymentMarkers = useMemo(
    () => chartData.filter((point) => point.payments > 0),
    [chartData],
  );

  return (
    <div className={styles.overviewStack}>
      <KpiRow label="Key metrics" variant="overview">
        {METRICS.map((item, index) => {
          const value = kpis?.[item.key];
          const current = value?.current ?? null;
          const previous = value?.previous ?? null;
          const descriptionId = `metric-definition-${item.key}`;
          const cardValue = formatMetric(item.key, current, currency);
          const definition =
            currency && (item.key === "revenue" || item.key === "revenuePerVisitor")
              ? `${item.definition} Values use ${currency}.`
              : item.definition;
          return (
            <KpiCard
              key={item.key}
              variant="overview"
              id={descriptionId}
              label={item.label}
              definition={definition}
              index={index}
              metric={item.key}
              selected={metric === item.key}
              title={definition}
              ariaLabel={`${item.label}: ${cardValue}. Click to chart this metric.`}
              onClick={() => setMetric(item.key)}
              value={<AnimatedMetric metric={item.key} value={current} currency={currency} />}
              footer={<ChangeBadge metric={item.key} current={current} previous={previous} />}
            />
          );
        })}
      </KpiRow>

      <section className={styles.chartPanel} aria-label="Traffic and revenue over time">
        <div className={styles.chartHeading}>
          <span className={styles.chartLegend}>
            <i />
            {selected?.label ?? "Visitors"}
          </span>
        </div>

        <div
          className={styles.chart}
          role="img"
          aria-label={`${selected?.label ?? "Visitors"} by ${bucket === "hour" ? "hour" : "day"}`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 14, right: 10, bottom: 2, left: -12 }}>
              <defs>
                <linearGradient id="overview-area-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-fill-from)" stopOpacity={0.23} />
                  <stop offset="75%" stopColor="var(--chart-fill-to)" stopOpacity={0.07} />
                  <stop offset="100%" stopColor="var(--chart-fill-to)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="label"
                tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                minTickGap={18}
                interval="preserveStartEnd"
              />
              <YAxis yAxisId="left" hide domain={[0, "auto"]} />
              {includesToday && chartData.length > 0 && (
                <ReferenceLine
                  yAxisId="left"
                  x={chartData[chartData.length - 1]?.label ?? ""}
                  stroke="var(--marker-now)"
                  strokeDasharray="2 4"
                />
              )}
              {includesToday && chartData.length > 0 && (
                <ReferenceDot
                  yAxisId="left"
                  x={chartData[chartData.length - 1]?.label ?? ""}
                  y={Math.max(...chartData.map((point) => point.current), 1)}
                  r={6}
                  fill="var(--marker-now)"
                  stroke="none"
                />
              )}
              <Tooltip
                cursor={{ stroke: "var(--card-border)", strokeDasharray: "4 4" }}
                content={<ChartTooltip metric={metric} currency={currency} />}
              />
              {paymentMarkers.map((point) => (
                <ReferenceDot
                  key={paymentMarkerKey(point)}
                  yAxisId="left"
                  x={point.label}
                  y={point.current}
                  r={0}
                  shape={<PaymentMarker payload={point} />}
                />
              ))}
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="chartCurrent"
                name="Current"
                stroke="var(--chart-line)"
                strokeWidth={2}
                fill="url(#overview-area-fill)"
                activeDot={{
                  r: 4,
                  strokeWidth: 2,
                  stroke: "var(--card-inner)",
                  fill: "var(--chart-fill-from)",
                }}
                isAnimationActive={animateChart}
                animationDuration={400}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
});

function AnimatedMetric({
  metric,
  value,
  currency,
}: {
  metric: OverviewMetric;
  value: number | null;
  currency: string | null;
}) {
  const prefersReducedMotion = usePrefersReducedMotion();
  if (value === null) return <>—</>;
  if (metric === "bounceRate") {
    return (
      <NumberFlow
        value={value * 100}
        locales="en-US"
        format={{ maximumFractionDigits: 1 }}
        suffix="%"
        animated={!prefersReducedMotion}
      />
    );
  }
  if (metric === "avgDuration") {
    const seconds = Math.max(0, Math.round(value / 1000));
    if (seconds < 60) {
      return (
        <NumberFlow value={seconds} locales="en-US" suffix="s" animated={!prefersReducedMotion} />
      );
    }
    return (
      <>
        <NumberFlow
          value={Math.floor(seconds / 60)}
          locales="en-US"
          suffix="m "
          animated={!prefersReducedMotion}
        />
        <NumberFlow
          value={seconds % 60}
          locales="en-US"
          suffix="s"
          animated={!prefersReducedMotion}
        />
      </>
    );
  }
  if (metric === "revenue" || metric === "revenuePerVisitor") {
    if (!currency) return <>—</>;
    const fractionDigits = currencyDigits(currency);
    return (
      <NumberFlow
        value={value / 10 ** fractionDigits}
        locales="en-US"
        format={{
          style: "currency",
          currency,
          maximumFractionDigits: fractionDigits,
          minimumFractionDigits: fractionDigits,
        }}
        animated={!prefersReducedMotion}
      />
    );
  }
  return (
    <NumberFlow
      value={value}
      locales="en-US"
      format={{ maximumFractionDigits: 0 }}
      animated={!prefersReducedMotion}
    />
  );
}

function ChangeBadge({
  metric,
  current,
  previous,
}: {
  metric: OverviewMetric;
  current: number | null;
  previous: number | null;
}) {
  if (current === null || previous === null) {
    return <span className={styles.kpiChangeQuiet}>No comparison</span>;
  }
  const change = percentChange(current, previous);
  if (change === null) {
    return <span className={styles.kpiChangeNew}>New this period</span>;
  }
  if (change === 0) {
    return <span className={styles.kpiChangeQuiet}>No change</span>;
  }
  const good = metric === "bounceRate" ? change < 0 : change > 0;
  const className = good ? styles.kpiChangeGood : styles.kpiChangeBad;
  return (
    <span className={className}>
      <ChangeArrow rising={change > 0} />
      {formatPercentChange(change)}
    </span>
  );
}

function ChangeArrow({ rising }: { rising: boolean }) {
  return (
    <svg viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path
        d={
          rising
            ? "M2 8.5 5.1 5.4l2 2L10 4.5M6.9 4.5H10v3.1"
            : "M2 3.5 5.1 6.6l2-2L10 7.5M6.9 7.5H10V4.4"
        }
      />
    </svg>
  );
}

function seriesMetric(
  point: OverviewSeriesPoint,
  metric: OverviewMetric,
  previous: boolean,
): number {
  switch (metric) {
    case "visitors":
      return previous ? point.previousVisitors : point.visitors;
    case "pageviews":
      return previous ? point.previousPageviews : point.pageviews;
    case "bounceRate":
      return previous ? point.previousBounceRate : point.bounceRate;
    case "avgDuration":
      return previous ? point.previousAvgDuration : point.avgDuration;
    case "revenue":
      return previous ? point.previousRevenue : point.revenue;
    case "revenuePerVisitor": {
      const revenue = previous ? point.previousRevenue : point.revenue;
      const visitors = previous ? point.previousVisitors : point.visitors;
      return visitors > 0 ? revenue / visitors : 0;
    }
  }
}

function ChartTooltip({
  active,
  label,
  payload,
  metric,
  currency,
}: {
  active?: boolean;
  label?: string | number;
  payload?: Array<{ payload?: ChartDatum }>;
  metric: OverviewMetric;
  currency: string | null;
}) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  const change = percentChange(point.current, point.previous);
  return (
    <div className={styles.chartTooltip}>
      <strong className={styles.tooltipDate}>{label}</strong>
      <div className={styles.tooltipValue}>
        <span>{METRICS.find((item) => item.key === metric)?.label}</span>
        <strong>{formatMetric(metric, point.current, currency)}</strong>
      </div>
      <div className={styles.tooltipValue}>
        <span>Previous period</span>
        <strong>
          {formatMetric(metric, point.previous, currency)}
          {change !== null ? ` · ${formatPercentChange(change)}` : ""}
        </strong>
      </div>
      <div className={styles.tooltipValue}>
        <span>Revenue</span>
        <strong>{formatMoney(point.revenue, currency)}</strong>
      </div>
      {point.payments > 0 && (
        <div className={styles.tooltipPayment}>
          <span className={styles.tooltipCoin}>$</span>
          <span>
            {point.payments} {point.payments === 1 ? "payment" : "payments"} ·{" "}
            {formatMoney(point.revenue, currency)}
            {point.topSource ? ` · top source ${point.topSource}` : ""}
          </span>
        </div>
      )}
    </div>
  );
}

function PaymentMarker({ cx, cy, payload }: { cx?: number; cy?: number; payload?: ChartDatum }) {
  if (cx === undefined || cy === undefined || !payload || payload.payments <= 0) return null;
  return (
    <g className={styles.paymentMarker} data-marker-key={`payment-${payload.label}`}>
      <circle
        cx={cx}
        cy={cy}
        r="9"
        fill="var(--money-fill)"
        stroke="var(--marker-money)"
        strokeWidth="1.5"
      />
      <text
        x={cx}
        y={cy + 3}
        textAnchor="middle"
        fill="var(--money-glyph)"
        fontSize="8"
        fontWeight="700"
      >
        $
      </text>
    </g>
  );
}

export function paymentMarkerKey(point: Pick<ChartDatum, "label">): string {
  return `payment-${point.label}`;
}

function formatMetric(
  metric: OverviewMetric,
  value: number | null,
  currency: string | null,
): string {
  if (value === null) return "—";
  if (metric === "bounceRate") return formatPercent(value);
  if (metric === "avgDuration") return formatDuration(value);
  if (metric === "revenue" || metric === "revenuePerVisitor") {
    return formatMoney(value, currency);
  }
  return new Intl.NumberFormat("en-US").format(value);
}

function formatPercent(value: number): string {
  const percent = value * 100;
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(percent)}%`;
}

function formatDuration(milliseconds: number): string {
  const seconds = Math.max(0, Math.round(milliseconds / 1000));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remaining = String(seconds % 60).padStart(2, "0");
  return `${minutes}m ${remaining}s`;
}

function formatMoney(amount: number, currency: string | null, compact = false): string {
  if (!currency) return "—";
  const fractionDigits = currencyDigits(currency);
  const major = amount / 10 ** fractionDigits;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: compact ? 0 : fractionDigits,
      minimumFractionDigits: compact ? 0 : fractionDigits,
      ...(compact ? { notation: "compact" as const } : {}),
    }).format(major);
  } catch {
    return `${amount} ${currency}`;
  }
}

function currencyDigits(currency: string): number {
  try {
    return (
      new Intl.NumberFormat("en-US", { style: "currency", currency }).resolvedOptions()
        .maximumFractionDigits ?? 2
    );
  } catch {
    return 2;
  }
}
