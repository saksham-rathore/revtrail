import { sql } from "drizzle-orm";
import { check, index, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const sites = pgTable(
  "sites",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => `site_${crypto.randomUUID().replaceAll("-", "")}`),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    domain: text("domain").notNull(),
    timezone: text("timezone").notNull().default("UTC"),
    overLimitAt: timestamp("over_limit_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("sites_owner_domain_unique").on(table.ownerId, table.domain),
    index("sites_owner_id_idx").on(table.ownerId),
    check("sites_domain_lowercase_check", sql`${table.domain} = lower(${table.domain})`),
  ],
);

export type Site = typeof sites.$inferSelect;
export type NewSite = typeof sites.$inferInsert;
