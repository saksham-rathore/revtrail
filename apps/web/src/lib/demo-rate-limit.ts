import { NextResponse } from "next/server";
import { getRedis } from "@/lib/redis";

const WINDOW_SECONDS = 60;
const MAX_REQUESTS_PER_WINDOW = 120;
const INCREMENT_WITH_TTL = `
  local count = redis.call("INCR", KEYS[1])
  if count == 1 then
    redis.call("EXPIRE", KEYS[1], tonumber(ARGV[1]))
  end
  return count
`;

/** Return a 429 response after the per-IP demo API quota is exhausted. */
export async function limitDemoApiRequest(request: Request): Promise<NextResponse | null> {
  const redis = getRedis({ silentIfMissing: true });
  if (!redis) return null;

  const forwardedIp =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",", 1)[0]?.trim();
  const clientKey = encodeURIComponent((forwardedIp || "unknown").slice(0, 128));
  const key = `revtrail:demo:read-limit:${clientKey}`;
  const count = await redis.eval<[string], number>(
    INCREMENT_WITH_TTL,
    [key],
    [String(WINDOW_SECONDS)],
  );

  if (Number(count) <= MAX_REQUESTS_PER_WINDOW) return null;

  return NextResponse.json(
    { error: "The public demo is receiving too many requests. Try again in a minute." },
    {
      status: 429,
      headers: { "Retry-After": String(WINDOW_SECONDS), "Cache-Control": "no-store" },
    },
  );
}
