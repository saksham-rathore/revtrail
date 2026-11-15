import { bigint, pgTable, primaryKey, text } from "drizzle-orm/pg-core";
import { sites } from "./sites";

export const usageMonthly = pgTable(
  "usage_monthly",
  {
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    month: text("month").notNull(),
    events: bigint("events", { mode: "number" }).default(0).notNull(),
  },
  (table) => [primaryKey({ columns: [table.siteId, table.month] })],
);

export type UsageMonthly = typeof usageMonthly.$inferSelect;
export type NewUsageMonthly = typeof usageMonthly.$inferInsert;
