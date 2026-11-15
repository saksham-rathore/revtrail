import type { Redis } from "@upstash/redis/cloudflare";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSecondaryStorage } from "./redis";

describe("getRedis", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it("returns null when Upstash credentials are missing", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    vi.spyOn(console, "warn").mockImplementation(() => {});

    const { getRedis } = await import("./redis");

    expect(getRedis()).toBeNull();
  });
});

describe("createSecondaryStorage", () => {
  it("prefixes keys and respects set TTLs", async () => {
    const redis = {
      get: vi.fn().mockResolvedValue("stored-value"),
      getdel: vi.fn().mockResolvedValue("consumed-value"),
      set: vi.fn().mockResolvedValue("OK"),
      del: vi.fn().mockResolvedValue(1),
      eval: vi.fn().mockResolvedValue(2),
    } as unknown as Redis;
    const storage = createSecondaryStorage(redis);

    await expect(storage.get("session")).resolves.toBe("stored-value");
    await storage.set("session", "serialized-value", 45);
    await storage.delete("session");

    expect(redis.get).toHaveBeenCalledWith("revtrail:auth:session");
    expect(redis.set).toHaveBeenCalledWith("revtrail:auth:session", "serialized-value", { ex: 45 });
    expect(redis.del).toHaveBeenCalledWith("revtrail:auth:session");
  });

  it("increments atomically and applies the window TTL only when the key is created", async () => {
    const redis = {
      get: vi.fn(),
      getdel: vi.fn(),
      set: vi.fn(),
      del: vi.fn(),
      eval: vi.fn().mockResolvedValue(3),
    } as unknown as Redis;
    const storage = createSecondaryStorage(redis);

    await expect(storage.increment("192.0.2.10|/sign-in/email", 60)).resolves.toBe(3);

    expect(redis.eval).toHaveBeenCalledWith(
      expect.stringContaining('redis.call("EXPIRE", KEYS[1], tonumber(ARGV[1]))'),
      ["revtrail:auth:192.0.2.10|/sign-in/email"],
      ["60"],
    );
  });
});
