import type { PageContext, TrailPayload } from "./types";
export declare function readPageContext(): PageContext;
export declare function readPageExtras(
  onCampaign: (key: string) => void,
): Pick<TrailPayload, "title" | "referrer" | "utm" | "clickId">;
export declare function basePayload(
  site: string,
  type: TrailPayload["type"],
  context: PageContext,
  ids: {
    visitorId(): string;
    sessionId(): string;
  },
): TrailPayload;
