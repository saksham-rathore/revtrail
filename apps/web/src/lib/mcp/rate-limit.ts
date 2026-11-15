import { getRedis } from "@/lib/redis";

const WINDOW_SECONDS = 60;
const MAX_REQUESTS_PER_WINDOW = 60;
const INCREMENT_WITH_TTL = `
  local count = redis.call("INCR", KEYS[1])
  if count == 1 then
    redis.call("EXPIRE", KEYS[1], tonumber(ARGV[1]))
  end
  return count
`;

/** Returns true while a key is within its per-minute request allowance. */
export async function isWithinMcpRateLimit(
  keyId: string,
  options: { now?: Date; redis?: ReturnType<typeof getRedis> } = {},
): Promise<boolean> {
  const redis = options.redis === undefined ? getRedis({ silentIfMissing: true }) : options.redis;
  if (!redis) return true;

  const now = options.now ?? new Date();
  const window = Math.floor(now.getTime() / (WINDOW_SECONDS * 1000));
  const count = await redis.eval<[string], number>(
    INCREMENT_WITH_TTL,
    [`revtrail:mcp:rate:${keyId}:${window}`],
    [String(WINDOW_SECONDS + 5)],
  );

  return Number(count) <= MAX_REQUESTS_PER_WINDOW;
}
