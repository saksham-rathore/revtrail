import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import type { createDb as createPostgresDb } from "../src";
import * as schema from "../src/schema";
import { applyMigrations } from "./migrations";

export async function createPglite() {
  const client = new PGlite();
  await client.exec(
    "DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public; DROP SCHEMA IF EXISTS drizzle CASCADE; CREATE SCHEMA drizzle;",
  );
  await applyMigrations((statement) => client.exec(statement));
  const rawDb = drizzle(client, { schema });
  // postgres-js returns row arrays from execute; PGlite returns a result object.
  // Normalize that one adapter difference so app query modules run unchanged.
  const db = new Proxy(rawDb, {
    get(target, property) {
      const value = Reflect.get(target, property, target) as unknown;
      if (property === "execute") {
        return async (...args: Parameters<typeof rawDb.execute>) => {
          const result = await (value as typeof rawDb.execute).apply(target, args);
          return result.rows;
        };
      }
      return typeof value === "function" ? value.bind(target) : value;
    },
  }) as unknown as ReturnType<typeof createPostgresDb>;

  return {
    client,
    db,
    async close() {
      await client.close();
    },
  };
}
