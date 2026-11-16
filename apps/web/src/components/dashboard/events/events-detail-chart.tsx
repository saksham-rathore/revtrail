"use client";

import { usePrefersReducedMotion } from "@number-flow/react";
import { useId, useRef } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DateBucket } from "@/lib/date-range";
import type { EventBucket } from "@/lib/queries/events";
import styles from "./events-view.module.css";

export function EventsDetailChart({ data, bucket }: { data: EventBucket[]; bucket: DateBucket }) {
  const gradientId = useId().replaceAll(":", "");
  const reduced = usePrefersReducedMotion();
  const hasRendered = useRef(false);
  const animate = !hasRendered.current && !reduced;
  hasRendered.current = true;

  return (
    <div
      className={styles.detailChart}
      role="img"
      aria-label={`Event count by ${bucket === "hour" ? "hour" : "day"}`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 12, right: 10, bottom: 2, left: -12 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-fill-from)" stopOpacity={0.23} />
              <stop offset="75%" stopColor="var(--chart-fill-to)" stopOpacity={0.07} />
              <stop offset="100%" stopColor="var(--chart-fill-to)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="3 4" />
          <XAxis
            dataKey="label"
            tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
            minTickGap={24}
          />
          <YAxis hide allowDecimals={false} domain={[0, (max: number) => Math.max(max, 3)]} />
          <Tooltip
            cursor={{ stroke: "var(--card-border)", strokeDasharray: "4 4" }}
            content={<EventTooltip />}
          />
          <Area
            type="monotone"
            dataKey="count"
            stroke="var(--chart-line)"
            strokeWidth={2}
            fill={`url(#${gradientId})`}
            activeDot={{
              r: 4,
              strokeWidth: 2,
              stroke: "var(--card-inner)",
              fill: "var(--chart-line)",
            }}
            isAnimationActive={animate}
            animationDuration={400}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function EventTooltip({
  active,
  label,
  payload,
}: {
  active?: boolean;
  label?: string | number;
  payload?: Array<{ value?: number | string }>;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className={styles.chartTooltip}>
      <strong>{label}</strong>
      <span>{Number(payload[0]?.value ?? 0).toLocaleString("en-US")} events</span>
    </div>
  );
}
