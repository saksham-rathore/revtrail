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

function eventProps(value: unknown): Record<string, string | number | boolean> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const clean: Record<string, string | number | boolean> = Object.create(null);
  let count = 0;
  try {
    for (const key of Object.keys(value)) {
      const safeKey = key.trim();
      if (!safeKey || safeKey.length > 64) continue;
      try {
        const item = (value as Record<string, unknown>)[key];
        if (typeof item === "string") clean[safeKey] = item.trim().slice(0, 200);
        else if (typeof item === "boolean" || (typeof item === "number" && isFinite(item)))
          clean[safeKey] = item;
        else continue;
      } catch {
        continue;
      }
      if (count++ > 18) break; // twentieth accepted property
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
    const trail = ((command: unknown, name?: unknown, props?: unknown): void => {
      try {
        if (command === "track") {
          if (typeof name !== "string") return;
          const validName = name.trim().slice(0, 64);
          if (!validName || !/^[\w .:-]+$/.test(validName)) return;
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
    }) as TrailApi;
    trail.track = (name, props) => trail("track", name, props);
    trail.identify = (userId) => trail("identify", userId);
    trail.visitorId = ids.visitorId;
    target.trail = trail;
    for (const args of queue) trail(args[0], args[1], args[2]);
  } catch {
    // An unavailable window API should not stop page execution.
  }
}
