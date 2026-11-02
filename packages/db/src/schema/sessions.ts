import { char, index, integer, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import { sites } from "./sites";

export type SessionDevice = "mobile" | "tablet" | "desktop";

export const sessions = pgTable(
  "sessions",
  {
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    sessionId: text("session_id").notNull(),
    visitorId: text("visitor_id").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    lastSeen: timestamp("last_seen", { withTimezone: true }).notNull(),
    entryPath: text("entry_path").notNull(),
    exitPath: text("exit_path"),
    pageviews: integer("pageviews").default(0).notNull(),
    referrer: text("referrer"),
    referrerHost: text("referrer_host"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    utmTerm: text("utm_term"),
    utmContent: text("utm_content"),
    clickId: text("click_id"),
    country: char("country", { length: 2 }),
    region: text("region"),
    city: text("city"),
    device: text("device").$type<SessionDevice>(),
    browser: text("browser"),
    os: text("os"),
    screenWidth: integer("screen_width"),
    lang: text("lang"),
  },
  (table) => [
    primaryKey({ columns: [table.siteId, table.sessionId] }),
    index("sessions_site_started_at_idx").on(table.siteId, table.startedAt),
    index("sessions_site_visitor_idx").on(table.siteId, table.visitorId),
  ],
);

export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;
