import type { PageContext, TrailPayload } from "./types";

type Ids = {
  visitorId(): string;
  sessionId(): string;
};
export declare function installApi(
  site: string,
  endpoint: string,
  ids: Ids,
  context: () => PageContext,
  send: (endpoint: string, payload: TrailPayload) => void,
): void;
