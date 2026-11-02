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
  uuid,
} from "drizzle-orm/pg-core";
import { sites } from "./sites";

export type EventType = "pageview" | "custom" | "engagement" | "identify" | "revenue";

export const events = pgTable(
  "events",
  {
    id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
    eventId: uuid("event_id").notNull(),
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    sessionId: text("session_id").notNull(),
    visitorId: text("visitor_id").notNull(),
    ts: timestamp("ts", { withTimezone: true }).notNull(),
    type: text("type").$type<EventType>().notNull(),
    name: text("name"),
    hostname: text("hostname").notNull(),
    path: text("path").notNull(),
    title: text("title"),
    durationMs: integer("duration_ms"),
    props: jsonb("props").$type<Record<string, string | number | boolean>>(),
    revenueAmount: bigint("revenue_amount", { mode: "number" }),
    currency: char("currency", { length: 3 }),
    paymentId: text("payment_id"),
  },
  (table) => [
    index("events_site_ts_idx").on(table.siteId, table.ts),
    index("events_site_type_ts_idx").on(table.siteId, table.type, table.ts),
    index("events_site_session_idx").on(table.siteId, table.sessionId),
    uniqueIndex("events_site_payment_unique").on(table.siteId, table.paymentId),
    uniqueIndex("events_event_id_unique").on(table.eventId),
  ],
);

export type Event = typeof events.$inferSelect;
export type NewEvent = typeof events.$inferInsert;
