import type { QueueMessage } from "./schema";

export type Env = {
  HYPERDRIVE: Hyperdrive;
  EVENTS_QUEUE: Queue<QueueMessage>;
  RATE_LIMITER: RateLimit;
  PROXY_RATE_LIMITER: RateLimit;
};

export type TrackerEnv = Env;

export type Site = { id: string; domain: string; overLimitAt: Date | null };

export type GeoProperties = {
  country?: string;
  region?: string;
  regionCode?: string;
  city?: string;
};

export type TrackerExecutionContext = Pick<ExecutionContext, "waitUntil">;
