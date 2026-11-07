import type { QueueMessage } from "./schema";

export type Env = {
  HYPERDRIVE: Hyperdrive;
  EVENTS_QUEUE: Queue<QueueMessage>;
  RATE_LIMITER: RateLimit;
};

export type TrackerEnv = Env;

export type Site = { id: string; domain: string };

export type GeoProperties = {
  country?: string;
  region?: string;
  regionCode?: string;
  city?: string;
};

export type TrackerExecutionContext = Pick<ExecutionContext, "waitUntil">;
