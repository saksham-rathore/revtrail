import { basePayload } from "./page";
import type { PageContext, TrailPayload } from "./types";

type Ids = { visitorId(): string; sessionId(): string };
type TrailMethods = {
  track(name: unknown, props?: unknown): void;
  identify(userId: unknown): void;
  visitorId(): string;
};
type QueueStub = ((...args: unknown[]) => void) & { q?: IArguments[] };
type TrailApi = QueueStub & TrailMethods;

function eventName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.trim().slice(0, 64);
  return name && /^[\w .:-]+$/.test(name) ? name : null;
}

function eventProps(value: unknown): Record<string, string | number | boolean> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const clean: Record<string, string | number | boolean> = Object.create(null);
  let count = 0;
  try {
    for (const key of Object.keys(value)) {
      if (count >= 20) break;
      const safeKey = key.trim();
      if (!safeKey || safeKey.length > 64) continue;
      let item: unknown;
      try {
        item = (value as Record<string, unknown>)[key];
      } catch {
        continue;
      }
      if (typeof item === "string") clean[safeKey] = item.trim().slice(0, 200);
      else if (typeof item === "boolean") clean[safeKey] = item;
      else if (typeof item === "number" && isFinite(item)) clean[safeKey] = item;
      else continue;
      count++;
    }
  } catch {
    // Proxies and unusual objects can fail while listing properties.
  }
  return count ? clean : undefined;
}

export function installApi(
  site: string,
  endpoint: string,
  ids: Ids,
  context: () => PageContext,
  send: (endpoint: string, payload: TrailPayload) => void,
): void {
  try {
    const target = window as Window & { trail?: TrailApi | { q?: IArguments[] } | QueueStub };
    const previous = target.trail;
    const queue = previous && Array.isArray(previous.q) ? previous.q : [];
    const trail = function (command: unknown, name?: unknown, props?: unknown): void {
      try {
        if (command === "track") {
          const validName = eventName(name);
          if (!validName) return;
          const payload = basePayload(site, "custom", context(), ids);
          payload.name = validName;
          const safeProps = eventProps(props);
          if (safeProps) payload.props = safeProps;
          send(endpoint, payload);
        } else if (command === "identify") {
          if (typeof name !== "string") return;
          const safeUserId = name.trim().slice(0, 128);
          if (!safeUserId) return;
          const payload = basePayload(site, "identify", context(), ids);
          payload.userId = safeUserId;
          send(endpoint, payload);
        }
      } catch {
        // Public calls are isolated from both host objects and user data.
      }
    } as TrailApi;
    trail.track = (name, props) => trail("track", name, props);
    trail.identify = (userId) => trail("identify", userId);
    trail.visitorId = () => {
      try {
        return ids.visitorId();
      } catch {
        return "";
      }
    };
    target.trail = trail;
    for (const args of queue) {
      try {
        trail(args[0], args[1], args[2]);
      } catch {
        // One invalid queued call must not discard later calls.
      }
    }
  } catch {
    // An unavailable window API should not stop page execution.
  }
}
