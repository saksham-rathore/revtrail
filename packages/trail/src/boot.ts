import { installApi } from "./api";
import { readConfig, shouldSkip } from "./config";
import { createEngagement } from "./engagement";
import { createIds } from "./ids";
import { basePayload, readPageContext, readPageExtras } from "./page";
import { sendPayload } from "./send";
import { watchPath } from "./spa";
import type { PageContext } from "./types";

export function initTrail(script: HTMLScriptElement | null): void {
  try {
    const config = readConfig(script);
    if (
      !config ||
      shouldSkip(
        config.allowLocalhost,
        location.hostname,
        location.protocol,
        navigator.webdriver === true,
      )
    )
      return;
    let storage: Storage | null = null;
    try {
      storage = localStorage;
      if (storage.getItem("trail_ignore") === "1") return;
    } catch {
      storage = null;
    }

    const ids = createIds(storage);
    let current: PageContext = readPageContext();
    const pageview = (context: PageContext) => {
      const extras = readPageExtras(ids.sessionId);
      const payload = basePayload(config.site, "pageview", context, ids);
      Object.assign(payload, extras);
      sendPayload(config.endpoint, payload);
    };
    const engagement = createEngagement((durationMs) => {
      const payload = basePayload(config.site, "engagement", current, ids);
      payload.durationMs = durationMs;
      sendPayload(config.endpoint, payload);
    });

    engagement.start();
    installApi(config.site, config.endpoint, ids, () => current, sendPayload);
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
    // The script is an optional add-on and must never break the host page.
  }
}
