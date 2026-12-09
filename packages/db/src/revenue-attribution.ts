import { sql } from "drizzle-orm";
import type { createDb } from "./index";

type Transaction = Parameters<Parameters<ReturnType<typeof createDb>["transaction"]>[0]>[0];

/** Serialize revenue recording and tracker writes for each site so neither can miss the other. */
export async function lockRevenueAttribution(tx: Transaction, siteIds: readonly string[]) {
  const siteValues = sql.join(
    siteIds.map((siteId) => sql`(${siteId}::text)`),
    sql`, `,
  );
  await tx.execute(sql`
    select pg_advisory_xact_lock(lock_key)
    from (
      select distinct hashtextextended('revtrail:revenue:' || site_id, 0) as lock_key
      from (values ${siteValues}) as sites(site_id)
      order by lock_key
    ) as locks
  `);
}
