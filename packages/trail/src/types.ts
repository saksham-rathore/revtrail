export type TrailPayload = {
  site: string;
  type: "pageview" | "custom" | "engagement" | "identify";
  hostname: string;
  path: string;
  title?: string;
  referrer?: string;
  visitorId: string;
  sessionId: string;
  screenWidth: number;
  lang?: string;
  utm?: {
    source?: string;
    medium?: string;
    campaign?: string;
    term?: string;
    content?: string;
  };
  clickId?: "gclid" | "fbclid" | "msclkid" | "ttclid" | "li_fat_id";
  name?: string;
  props?: Record<string, string | number | boolean>;
  durationMs?: number;
  userId?: string;
};

export type PageContext = {
  hostname: string;
  path: string;
  pathKey: string;
  screenWidth: number;
  lang?: string;
};
