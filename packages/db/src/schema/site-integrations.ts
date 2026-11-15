import { pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import { sites } from "./sites";

export type SiteIntegrationProvider = "dodo";
export type SiteIntegrationStatus = "pending" | "active";

export const siteIntegrations = pgTable(
  "site_integrations",
  {
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    provider: text("provider").$type<SiteIntegrationProvider>().notNull(),
    webhookSecretEncrypted: text("webhook_secret_encrypted").notNull(),
    status: text("status").$type<SiteIntegrationStatus>().notNull(),
    lastEventAt: timestamp("last_event_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.siteId, table.provider] })],
);

export type SiteIntegration = typeof siteIntegrations.$inferSelect;
export type NewSiteIntegration = typeof siteIntegrations.$inferInsert;
