import { index, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import { sites } from "./sites";

export const visitors = pgTable(
  "visitors",
  {
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    visitorId: text("visitor_id").notNull(),
    firstSeen: timestamp("first_seen", { withTimezone: true }).notNull(),
    lastSeen: timestamp("last_seen", { withTimezone: true }).notNull(),
    userId: text("user_id"),
    firstReferrerHost: text("first_referrer_host"),
    firstUtmSource: text("first_utm_source"),
    firstUtmMedium: text("first_utm_medium"),
    firstUtmCampaign: text("first_utm_campaign"),
  },
  (table) => [
    primaryKey({ columns: [table.siteId, table.visitorId] }),
    index("visitors_site_user_idx").on(table.siteId, table.userId),
  ],
);

export type Visitor = typeof visitors.$inferSelect;
export type NewVisitor = typeof visitors.$inferInsert;
