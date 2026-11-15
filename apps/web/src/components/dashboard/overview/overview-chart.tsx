"use client";

import { useMemo, useState } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DateBucket } from "@/lib/date-range";
import type { OverviewKpis, OverviewMetric, OverviewSeriesPoint } from "@/lib/queries/overview";
import { formatPercentChange, percentChange } from "@/lib/sources";
import styles from "./overview.module.css";

const METRICS: { key: OverviewMetric; label: string; shortLabel: string }[] = [
  { key: "visitors", label: "Visitors", shortLabel: "Visitors" },
  { key: "pageviews", label: "Pageviews", shortLabel: "Pageviews" },
  { key: "sessions", label: "Sessions", shortLabel: "Sessions" },
  { key: "bounceRate", label: "Bounce rate", shortLabel: "Bounce rate" },
  { key: "avgDuration", label: "Avg. session duration", shortLabel: "Avg. duration" },
];

type ChartRow = { label: string; current: number; previous: number };

export function OverviewChart({
  kpis,
  series,
  bucket,
}: {
  kpis: OverviewKpis;
  series: OverviewSeriesPoint[];
  bucket: DateBucket;
}) {
  const [metric, setMetric] = useState<OverviewMetric>("visitors");
  const selected = METRICS.find((item) => item.key === metric) ?? METRICS[0]!;

  const chartData = useMemo<ChartRow[]>(
    () =>
      series.map((point) => ({
        label: point.label,
        current: seriesMetric(point, metric, false),
        previous: seriesMetric(point, metric, true),
      })),
    [metric, series],
  );

  return (
    <section className={styles.trendPanel} aria-label="Traffic overview">
      <div className={styles.kpiGrid}>
        {METRICS.map((item) => {
          const value = kpis[item.key];
          const current = value.current;
          const previous = value.previous;
          const delta =
            current === null || previous === null ? null : percentChange(current, previous);
          return (
            <button
              type="button"
              key={item.key}
              className={`${styles.kpiCard}${metric === item.key ? ` ${styles.kpiSelected}` : ""}`}
              aria-pressed={metric === item.key}
              onClick={() => setMetric(item.key)}
            >
              <span className={styles.kpiLabel}>{item.label}</span>
              <strong className={styles.kpiValue}>{formatMetric(metric, current)}</strong>
              <ChangeBadge
                metric={metric}
                value={delta}
                hasBaseline={current !== null && previous !== null}
              />
            </button>
          );
        })}
      </div>

      <div className={styles.chartHeading}>
        <div>
          <h3>{selected.shortLabel}</h3>
          <p>Compared with the previous period</p>
        </div>
        <section className={styles.legend} aria-label="Chart legend">
          <span>
            <i className={styles.currentLegend} />
            Current
          </span>
          <span>
            <i className={styles.previousLegend} />
            Previous
          </span>
        </section>
      </div>

      <div
        className={styles.chart}
        role="img"
        aria-label={`${selected.label} by ${bucket === "hour" ? "hour" : "day"}`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 13, right: 4, bottom: 0, left: -17 }}>
            <CartesianGrid vertical={false} stroke="var(--dash-soft-border)" />
            <XAxis
              dataKey="label"
              tick={{ fill: "var(--dash-muted)", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              minTickGap={16}
              interval="preserveStartEnd"
            />
            <YAxis
              width={43}
              tick={{ fill: "var(--dash-muted)", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(value) => axisValue(metric, Number(value))}
              allowDecimals={metric === "bounceRate" || metric === "avgDuration"}
            />
            <Tooltip
              cursor={{ stroke: "var(--dash-border)", strokeDasharray: "3 4" }}
              contentStyle={{
                background: "var(--dash-panel)",
                borderColor: "var(--dash-border)",
                borderRadius: 8,
                color: "var(--dash-ink)",
                fontSize: 11,
              }}
              labelStyle={{ color: "var(--dash-muted)", marginBottom: 5 }}
              formatter={(value, name) => [
                formatMetric(metric, Number(value ?? 0)),
                name === "current" ? "Current" : "Previous",
              ]}
            />
            <Area
              type="monotone"
              dataKey="current"
              stroke="var(--dash-accent)"
              strokeWidth={2}
              fill="var(--dash-accent-soft)"
              fillOpacity={0.62}
              activeDot={{ r: 4, strokeWidth: 0, fill: "var(--dash-accent)" }}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="previous"
              stroke="var(--dash-muted)"
              strokeOpacity={0.62}
              strokeWidth={1.5}
              strokeDasharray="4 4"
              dot={false}
              activeDot={{ r: 3, strokeWidth: 0, fill: "var(--dash-muted)" }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

function ChangeBadge({
  metric,
  value,
  hasBaseline,
}: {
  metric: OverviewMetric;
  value: number | null;
  hasBaseline: boolean;
}) {
  if (!hasBaseline) return <span className={styles.kpiChangeQuiet}>— vs previous</span>;
  if (value === null) return <span className={styles.kpiChangeNew}>New vs previous</span>;
  if (value === 0) return <span className={styles.kpiChangeQuiet}>0% vs previous</span>;

  const good = metric === "bounceRate" ? value < 0 : value > 0;
  const rising = value > 0;
  const className = good ? styles.kpiChangeGood : styles.kpiChangeBad;

  return (
    <span className={className}>
      <svg viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <path
          d={
            rising
              ? "M2 8.5 5.1 5.4l2 2L10 4.5M6.9 4.5H10v3.1"
              : "M2 3.5 5.1 6.6l2-2L10 7.5M6.9 7.5H10V4.4"
          }
        />
      </svg>
      {formatPercentChange(value)} vs previous
    </span>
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
    case "sessions":
      return previous ? point.previousSessions : point.sessions;
    case "bounceRate":
      return previous ? point.previousBounceRate : point.bounceRate;
    case "avgDuration":
      return previous ? point.previousAvgDuration : point.avgDuration;
  }
}

function formatMetric(metric: OverviewMetric, value: number | null): string {
  if (value === null) return "—";
  if (metric === "bounceRate") return formatPercent(value);
  if (metric === "avgDuration") return formatDuration(value);
  return new Intl.NumberFormat("en-US").format(value);
}

function axisValue(metric: OverviewMetric, value: number): string {
  if (metric === "bounceRate") return formatPercent(value);
  if (metric === "avgDuration") return formatDuration(value);
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(
    value,
  );
}

function formatPercent(value: number): string {
  const percent = value * 100;
  return `${Number.isInteger(percent) ? percent : percent.toFixed(1)}%`;
}

function formatDuration(milliseconds: number): string {
  const seconds = milliseconds / 1000;
  if (seconds < 60) return `${seconds < 10 ? seconds.toFixed(1) : Math.round(seconds)}s`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes}m ${Math.round(seconds % 60)}s`;
}
