export type TrailConfig = {
  site: string;
  endpoint: string;
  allowLocalhost: boolean;
};
export declare function readConfig(script: HTMLScriptElement | null): TrailConfig | null;
export declare function shouldSkip(
  allowLocalhost: boolean,
  hostname: string,
  protocol: string,
  webdriver: boolean,
): boolean;
