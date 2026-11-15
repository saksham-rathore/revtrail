import { Redis } from "@upstash/redis/cloudflare";

const KEY_PREFIX = "revtrail:auth:";
const INCREMENT_WITH_TTL = `
  local count = redis.call("INCR", KEYS[1])
  if count == 1 then
    redis.call("EXPIRE", KEYS[1], tonumber(ARGV[1]))
  end
  return count
`;

let cachedRedis: Redis | undefined;
let cachedCredentials: string | undefined;
let missingRedisWarningLogged = false;

type RedisCommands = Pick<Redis, "get" | "set" | "del" | "getdel" | "eval">;

export function getRedis(options: { silentIfMissing?: boolean } = {}) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    const isNextBuild = process.env.NEXT_PHASE === "phase-production-build";
    if (process.env.NODE_ENV === "production" && !isNextBuild && !options.silentIfMissing) {
      throw new Error(
        "UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are required in production to enable distributed auth rate limiting.",
      );
    }

    if (
      process.env.NODE_ENV !== "production" &&
      !options.silentIfMissing &&
      !missingRedisWarningLogged
    ) {
      console.warn(
        "Upstash Redis is not configured; auth rate limiting is using in-memory storage, which is local to each runtime isolate.",
      );
      missingRedisWarningLogged = true;
    }

    return null;
  }

  const credentials = `${url}\n${token}`;
  if (!cachedRedis || cachedCredentials !== credentials) {
    cachedRedis = new Redis({ url, token, automaticDeserialization: false });
    cachedCredentials = credentials;
  }

  return cachedRedis;
}

export function createSecondaryStorage(redis: RedisCommands) {
  const key = (value: string) => `${KEY_PREFIX}${value}`;

  return {
    async get(value: string) {
      return redis.get<string>(key(value));
    },
    async getAndDelete(value: string) {
      return redis.getdel(key(value));
    },
    async increment(value: string, ttl: number) {
      const ttlSeconds = Math.max(1, Math.ceil(ttl));
      const count = await redis.eval<[string], number>(
        INCREMENT_WITH_TTL,
        [key(value)],
        [String(ttlSeconds)],
      );
      return Number(count);
    },
    async set(value: string, stored: string, ttl?: number) {
      const ttlSeconds =
        ttl !== undefined && Number.isFinite(ttl) && ttl > 0 ? Math.ceil(ttl) : undefined;
      if (ttlSeconds === undefined) {
        await redis.set(key(value), stored);
      } else {
        await redis.set(key(value), stored, { ex: ttlSeconds });
      }
    },
    async delete(value: string) {
      await redis.del(key(value));
    },
  };
}
