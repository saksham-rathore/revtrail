import { createDb, eq, sites } from "@revtrail/db";
import type { Site, TrackerEnv } from "./env";

const FOUND_TTL_MS = 5 * 60 * 1000;
const MISSING_TTL_MS = 60 * 1000;
const memoryCache = new Map<string, { value: Site | null; expiresAt: number }>();

function cacheKey(siteId: string): Request {
  return new Request(`https://revtrail-cache.invalid/sites/${encodeURIComponent(siteId)}`);
}

function getWorkersCache(): Cache | undefined {
  const cacheStorage = (globalThis as typeof globalThis & {
    caches?: CacheStorage & { default?: Cache };
  }).caches;
  return cacheStorage?.default;
}

async function readWorkersCache(siteId: string): Promise<Site | null | undefined> {
  const cache = getWorkersCache();
  if (!cache) return undefined;

  try {
    const response = await cache.match(cacheKey(siteId));
    if (!response) return undefined;
    return (await response.json()) as Site | null;
  } catch {
    // Cache API failures should fall through to the authoritative database lookup.
    return undefined;
  }
}

async function writeWorkersCache(siteId: string, value: Site | null): Promise<void> {
  const cache = getWorkersCache();
  if (!cache) return;

  const ttl = value ? FOUND_TTL_MS : MISSING_TTL_MS;
  try {
    await cache.put(
      cacheKey(siteId),
      new Response(JSON.stringify(value), {
        headers: { "Cache-Control": `public, max-age=${Math.floor(ttl / 1000)}` },
      }),
    );
  } catch {
    // A cache write is an optimization; the selected site is still usable for this request.
  }
}

export async function getSite(siteId: string, env: TrackerEnv): Promise<Site | null> {
  const cached = memoryCache.get(siteId);
  if (cached && cached.expiresAt > Date.now()) return cached.value;
  memoryCache.delete(siteId);

  const workersValue = await readWorkersCache(siteId);
  if (workersValue !== undefined) {
    memoryCache.set(siteId, {
      value: workersValue,
      expiresAt: Date.now() + (workersValue ? FOUND_TTL_MS : MISSING_TTL_MS),
    });
    return workersValue;
  }

  // The bounded cache keeps the site's ownership/domain check off the collect hot path.
  const db = createDb(env.HYPERDRIVE.connectionString);
  let site: Site | null;
  try {
    const rows = await db.select({ id: sites.id, domain: sites.domain }).from(sites).where(eq(sites.id, siteId)).limit(1);
    site = rows[0] ?? null;
  } finally {
    await db.$client.end();
  }

  const ttl = site ? FOUND_TTL_MS : MISSING_TTL_MS;
  memoryCache.set(siteId, { value: site, expiresAt: Date.now() + ttl });
  await writeWorkersCache(siteId, site);
  return site;
}
