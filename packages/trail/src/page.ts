import type { PageContext, TrailPayload } from "./types";

export function readPageContext(): PageContext {
  const hostname = window.location.hostname;
  const pathKey = window.location.pathname || "/";
  const context: PageContext = {
    hostname,
    path: pathKey.slice(0, 512),
    pathKey,
    screenWidth: window.screen.width || 0,
  };
  const lang = window.navigator.language;
  if (lang) context.lang = lang;
  return context;
}

function trimmed(value: string | null, limit: number): string | undefined {
  const result = value?.trim().slice(0, limit);
  return result || undefined;
}

export function readPageExtras(): Pick<TrailPayload, "title" | "referrer" | "utm" | "clickId"> {
  const extras: Pick<TrailPayload, "title" | "referrer" | "utm" | "clickId"> = {};
  extras.title = document.title.slice(0, 200);
  const host = window.location.hostname;
  const rawReferrer = document.referrer;
  if (rawReferrer) {
    try {
      const referrer = new URL(rawReferrer);
      if (referrer.hostname !== host) {
        extras.referrer = `${referrer.origin}${referrer.pathname}`.slice(0, 512);
      }
    } catch {
      // Invalid referrers are optional page metadata.
    }
  }
  const params = new URLSearchParams(window.location.search);
  const utm: NonNullable<TrailPayload["utm"]> = {};
  for (const key of ["source", "medium", "campaign", "term", "content"] as const) {
    const value = trimmed(params.get(`utm_${key}`), 200);
    if (value) utm[key] = value;
  }
  if (Object.keys(utm).length) extras.utm = utm;
  const clickId = ["gclid", "fbclid", "msclkid", "ttclid", "li_fat_id"].find((id) => params.has(id));
  if (clickId) extras.clickId = clickId as NonNullable<TrailPayload["clickId"]>;
  return extras;
}

export function basePayload(site: string, type: TrailPayload["type"], context: PageContext, ids: { visitorId(): string; sessionId(): string }): TrailPayload {
  const payload: TrailPayload = {
    site,
    type,
    hostname: context.hostname,
    path: context.path,
    visitorId: ids.visitorId(),
    sessionId: ids.sessionId(),
    screenWidth: context.screenWidth,
  };
  if (context.lang) payload.lang = context.lang;
  return payload;
}
