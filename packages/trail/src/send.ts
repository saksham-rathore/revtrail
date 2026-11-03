import type { TrailPayload } from "./types";

export function sendPayload(endpoint: string, payload: TrailPayload): void {
  const body = JSON.stringify(payload);
  if (new Blob([body]).size > 8192) return;
  try {
    if (navigator.sendBeacon?.(endpoint, body)) return;
  } catch {
    // Fall back to fetch when the browser refuses a beacon.
  }
  try {
    void fetch(endpoint, {
      method: "POST",
      body,
      keepalive: true,
      headers: { "Content-Type": "text/plain" },
    }).catch(() => undefined);
  } catch {
    // Network failures must remain invisible to the host page.
  }
}
