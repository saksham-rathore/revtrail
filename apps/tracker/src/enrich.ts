import { UAParser } from "ua-parser-js";
import type { GeoProperties } from "./env";
import type { QueueMessage, TrailPayload } from "./schema";

const clickAttribution = {
  gclid: { source: "google", medium: "cpc" },
  fbclid: { source: "facebook", medium: "paid" },
  msclkid: { source: "bing", medium: "cpc" },
  ttclid: { source: "tiktok", medium: "paid" },
  li_fat_id: { source: "linkedin", medium: "paid" },
} satisfies Record<NonNullable<TrailPayload["clickId"]>, { source: string; medium: string }>;

export function applyClickAttribution(payload: TrailPayload): TrailPayload {
  const hasUtm = Object.values(payload.utm ?? {}).some((value) => value !== undefined && value !== "");
  if (!payload.clickId || hasUtm) return payload;

  return { ...payload, utm: clickAttribution[payload.clickId] };
}

export function getReferrerHost(referrer?: string): string | undefined {
  if (!referrer) return undefined;

  try {
    return new URL(referrer).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return undefined;
  }
}

function getDevice(
  parsedType: string | undefined,
  screenWidth: number,
): QueueMessage["device"] {
  if (parsedType === "mobile") return "mobile";
  if (parsedType === "tablet") return "tablet";
  if (screenWidth < 768) return "mobile";
  if (screenWidth < 1024) return "tablet";
  return "desktop";
}

function optionalGeoValue(value: string | undefined): string | undefined {
  return value?.trim() || undefined;
}

export function enrichPayload(
  input: TrailPayload,
  userAgent: string,
  cf?: GeoProperties,
): Omit<QueueMessage, "eventId" | "ts"> {
  const payload = applyClickAttribution(input);
  const ua = new UAParser(userAgent).getResult();
  const country = optionalGeoValue(cf?.country)?.toUpperCase();
  const region = optionalGeoValue(cf?.region ?? cf?.regionCode);
  const city = optionalGeoValue(cf?.city);
  const referrerHost = getReferrerHost(payload.referrer);
  const browser = optionalGeoValue(ua.browser.name);
  const os = optionalGeoValue(ua.os.name);

  return {
    ...payload,
    device: getDevice(ua.device.type, payload.screenWidth),
    ...(country?.length === 2 ? { country } : {}),
    ...(region ? { region } : {}),
    ...(city ? { city } : {}),
    ...(referrerHost ? { referrerHost } : {}),
    ...(browser ? { browser } : {}),
    ...(os ? { os } : {}),
  };
}
