"use client";

import { usePrefersReducedMotion } from "@number-flow/react";
import {
  Bar,
  ComposedChart,
  Line,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatDay, formatMoney, formatPercent } from "@/components/dashboard/sources/format";
import { Panel } from "@/components/dashboard/ui";
import type { RevenueSeriesPoint } from "@/lib/queries/revenue";
import styles from "./revenue-view.module.css";

type Datum = { day: string; label: string; revenue: number; share: number };

export function RevenueChart({
  series,
  currency,
  rangeLabel,
}: {
  series: RevenueSeriesPoint[];
  currency: string | null;
  rangeLabel: string;
}) {
  const reduced = usePrefersReducedMotion();
  const positiveTotal = series.reduce((total, point) => total + Math.max(point.revenue, 0), 0);
  const data: Datum[] = series.map((point) => ({
    day: point.day,
    label: formatDay(point.day, point.label),
    revenue: point.revenue,
    share: positiveTotal > 0 ? Math.max(point.revenue, 0) / positiveTotal : 0,
  }));
  const markers = data.filter((point) => point.revenue !== 0);

  return (
    <Panel
      label="Net revenue over time"
      order={1}
      toolbar={
        <>
          <span className={styles.legend}>
            <span>
              <i className={styles.legendBar} />
              Net revenue
            </span>
            <span>
              <i className={styles.legendMarker}>$</i>
              Day with payments
            </span>
          </span>
          <span className={styles.chartRange}>
            {rangeLabel}
            {currency ? ` · ${currency}` : ""}
          </span>
        </>
      }
    >
      {data.length === 0 ? (
        <p className={styles.noChart}>No daily revenue in this date range.</p>
      ) : (
        <div
          className={styles.chart}
          role="img"
          aria-label={`Daily net revenue in ${currency ?? "the selected currency"}`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 18, right: 14, bottom: 2, left: 14 }}>
              <XAxis
                dataKey="day"
                tickFormatter={(day: string) => formatDay(day)}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                minTickGap={18}
                interval="preserveStartEnd"
              />
              <YAxis yAxisId="money" hide domain={[(min: number) => Math.min(0, min), "auto"]} />
              <ReferenceLine yAxisId="money" y={0} stroke="var(--chart-grid)" />
              <Tooltip
                cursor={{ fill: "var(--surface-hover)", opacity: 0.5 }}
                content={<RevenueTooltip currency={currency} />}
              />
              <Bar
                yAxisId="money"
                dataKey="revenue"
                maxBarSize={44}
                radius={[7, 7, 0, 0]}
                fill="var(--bar-pages)"
                isAnimationActive={!reduced}
                animationDuration={500}
              />
              <Line
                yAxisId="money"
                type="monotone"
                dataKey="revenue"
                stroke="var(--chart-line)"
                strokeWidth={2}
                dot={false}
                activeDot={false}
                isAnimationActive={!reduced}
                animationDuration={600}
              />
              {markers.map((point) => (
                <ReferenceDot
                  key={point.day}
                  yAxisId="money"
                  x={point.day}
                  y={point.revenue}
                  r={0}
                  shape={<MoneyMarker />}
                />
              ))}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  );
}

function MoneyMarker({ cx, cy }: { cx?: number; cy?: number }) {
  if (cx === undefined || cy === undefined) return null;
  return (
    <g className={styles.marker}>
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

function RevenueTooltip({
  active,
  payload,
  currency,
}: {
  active?: boolean;
  payload?: Array<{ payload?: Datum }>;
  currency: string | null;
}) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return (
    <div className={styles.tooltip}>
      <strong className={styles.tooltipDate}>{point.label}</strong>
      <div className={styles.tooltipRow}>
        <span>Net revenue</span>
        <strong>{formatMoney(point.revenue, currency)}</strong>
      </div>
      <div className={styles.tooltipRow}>
        <span>Share of period</span>
        <strong>{formatPercent(point.share)}</strong>
      </div>
    </div>
  );
}
