import { installApi } from "../../trail/src/api";
import { shouldSkip } from "../../trail/src/config";
import { createEngagement } from "../../trail/src/engagement";
import { createIds } from "../../trail/src/ids";
import { basePayload, readPageContext, readPageExtras } from "../../trail/src/page";
import { sendPayload } from "../../trail/src/send";
import { watchPath } from "../../trail/src/spa";
import type { PageContext, TrailPayload } from "../../trail/src/types";

const DEFAULT_ENDPOINT = "https://e.revtrail.app/collect";

type TrailMethods = {
  track?: (name: unknown, props?: unknown) => void;
  identify?: (userId: unknown) => void;
  visitorId?: () => string;
};
type QueueStub = ((command: unknown, name?: unknown, props?: unknown) => void) & {
  q?: IArguments[];
};
type TrailGlobal = TrailMethods & QueueStub;

declare global {
  interface Window {
    trail?: TrailGlobal;
  }
}

let initialized = false;

export type InitOptions = {
  site: string;
  endpoint?: string;
  proxy?: boolean;
  allowLocalhost?: boolean;
};

/** Start browser collection. Safe to call from shared browser/server modules. */
export function init(options: InitOptions): void {
  if (typeof window === "undefined" || initialized) return;
  initialized = true;

  try {
    const site = options.site.trim();
    if (!site) return;

    // The script tag owns pageviews and navigation tracking when it has already
    // installed (or queued) its public API. Keep using that API to avoid dupes.
    if (window.trail) return;

    const endpoint =
      options.endpoint?.trim() || (options.proxy ? "/_rt/collect" : DEFAULT_ENDPOINT);
    if (
      shouldSkip(
        options.allowLocalhost === true,
        window.location.hostname,
        window.location.protocol,
        window.navigator.webdriver === true,
      )
    )
      return;

    let storage: Storage | null = null;
    try {
      storage = window.localStorage;
      if (storage.getItem("trail_ignore") === "1") return;
    } catch {
      storage = null;
    }

    const ids = createIds(storage);
    let current: PageContext = readPageContext();
    const pageview = (context: PageContext) => {
      const extras = readPageExtras(ids.sessionId);
      const payload = basePayload(site, "pageview", context, ids);
      Object.assign(payload, extras);
      sendPayload(endpoint, payload);
    };
    const engagement = createEngagement((durationMs) => {
      const payload = basePayload(site, "engagement", current, ids);
      payload.durationMs = durationMs;
      sendPayload(endpoint, payload);
    });

    engagement.start();
    installApi(site, endpoint, ids, () => current, sendPayload);
    pageview(current);
    watchPath(() => {
      const next = readPageContext();
      if (next.pathKey === current.pathKey) return;
      engagement.leave();
      current = next;
      engagement.start();
      pageview(next);
    });
  } catch {
    // Analytics is optional and must not interrupt the host page.
  }
}

export function track(name: string, props?: Record<string, string | number | boolean>): void {
  if (typeof window === "undefined") return;
  try {
    const api = window.trail;
    if (typeof api?.track === "function") api.track(name, props);
    else if (typeof api === "function") api("track", name, props);
  } catch {
    // Public calls must not interrupt the host page.
  }
}

export function identify(userId: string): void {
  if (typeof window === "undefined") return;
  try {
    const api = window.trail;
    if (typeof api?.identify === "function") api.identify(userId);
    else if (typeof api === "function") api("identify", userId);
  } catch {
    // Public calls must not interrupt the host page.
  }
}

export function visitorId(): string {
  if (typeof window === "undefined") return "";
  try {
    return typeof window.trail?.visitorId === "function" ? window.trail.visitorId() : "";
  } catch {
    return "";
  }
}

export type { TrailPayload } from "../../trail/src/types";
