import { createDb } from "@revtrail/db";

type RevtrailDb = ReturnType<typeof createDb>;

let dbPromise: Promise<RevtrailDb> | undefined;

/**
 * Reuse one postgres-js pool per worker isolate / Node process. Cloudflare keeps
 * isolates warm, so opening a new pool for each request wastes connections and
 * can exhaust Neon. Hyperdrive supplies the pooled connection string in Workers.
 */
export function getDb(): Promise<RevtrailDb> {
  dbPromise ??= createDatabase();
  return dbPromise;
}

async function createDatabase(): Promise<RevtrailDb> {
  let connectionString: string | undefined;

  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const context = await getCloudflareContext({ async: true });
    const bindings = context.env as typeof context.env & {
      HYPERDRIVE?: { connectionString?: string };
    };
    connectionString = bindings.HYPERDRIVE?.connectionString;
  } catch {
    // In Next's Node runtime there is no Cloudflare request binding.
  }

  connectionString ??= process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL or the Cloudflare HYPERDRIVE binding is required.");
  }

  return createDb(connectionString);
}
