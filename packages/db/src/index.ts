import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export { desc, eq, sql } from "drizzle-orm";
export { lockRevenueAttribution } from "./revenue-attribution";
export * from "./schema";
export { schema };

// In production, callers will pass the connection string from their Cloudflare Hyperdrive binding.
export function createDb(connectionString: string) {
  const client = postgres(connectionString, { prepare: false });

  return drizzle(client, { schema });
}
