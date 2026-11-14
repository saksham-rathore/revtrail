import {
  bigint,
  char,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sites } from "./sites";

export type EventType = "pageview" | "custom" | "revenue";

export const events = pgTable(
  "events",
  {
    id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    ts: timestamp("ts", { withTimezone: true }).defaultNow().notNull(),
    type: text("type").$type<EventType>().notNull(),
    name: text("name"),
    visitorId: text("visitor_id").notNull(),
    sessionId: text("session_id").notNull(),
    path: text("path").notNull(),
    referrer: text("referrer").notNull(),
    referrerHost: text("referrer_host"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    country: text("country"),
    city: text("city"),
    device: text("device"),
    browser: text("browser"),
    os: text("os"),
    lang: text("lang"),
    durationMs: integer("duration_ms"),
    props: jsonb("props").$type<Record<string, unknown>>(),
    revenueAmount: bigint("revenue_amount", { mode: "number" }),
    currency: char("currency", { length: 3 }),
    paymentId: text("payment_id"),
  },
  (table) => [
    index("events_site_ts_idx").on(table.siteId, table.ts),
    index("events_site_visitor_idx").on(table.siteId, table.visitorId),
    index("events_site_type_ts_idx").on(table.siteId, table.type, table.ts),
    uniqueIndex("events_site_payment_unique").on(table.siteId, table.paymentId),
  ],
);
