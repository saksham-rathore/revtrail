"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DateBucket } from "@/lib/date-range";
import type { EventBucket } from "@/lib/queries/events";
import styles from "./events-view.module.css";

export function EventsDetailChart({ data, bucket }: { data: EventBucket[]; bucket: DateBucket }) {
  return (
    <div className={styles.detailChart}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 9, right: 3, bottom: 0, left: -18 }}>
          <CartesianGrid vertical={false} stroke="var(--dash-soft-border)" />
          <XAxis
            dataKey="label"
            tick={{ fill: "var(--dash-muted)", fontSize: 9 }}
            axisLine={false}
            tickLine={false}
            interval={bucket === "hour" ? 3 : "preserveStartEnd"}
            minTickGap={12}
          />
          <YAxis hide allowDecimals={false} />
          <Tooltip
            cursor={{ fill: "var(--dash-sidebar)" }}
            contentStyle={{
              background: "var(--dash-panel)",
              borderColor: "var(--dash-border)",
              borderRadius: 8,
              color: "var(--dash-ink)",
              fontSize: 11,
            }}
            formatter={(value) => [Number(value ?? 0), "Events"]}
          />
          <Bar dataKey="count" fill="var(--dash-accent)" radius={[3, 3, 0, 0]} maxBarSize={17} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
