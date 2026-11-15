export type TrailConfig = { site: string; endpoint: string; allowLocalhost: boolean };

export function readConfig(script: HTMLScriptElement | null): TrailConfig | null {
  if (!script) return null;
  const site = script.getAttribute("data-site")?.trim();
  if (!site) return null;

  const api = script.getAttribute("data-api")?.trim();
  const endpoint = new URL(
    (api?.replace(/\/+$/, "") || "") + "/collect",
    api ? location.href : script.src || location.href,
  );
  return {
    site,
    endpoint: endpoint.href,
    allowLocalhost: script.hasAttribute("data-allow-localhost"),
  };
}

export function shouldSkip(
  allowLocalhost: boolean,
  hostname: string,
  protocol: string,
  webdriver: boolean,
): boolean {
  return (
    protocol === "file:" ||
    (!allowLocalhost && (webdriver || /(^|\.)localhost$|^(127\.0\.0\.1|\[::1\])$/i.test(hostname)))
  );
}
