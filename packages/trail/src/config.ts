export type TrailConfig = { site: string; endpoint: string; allowLocalhost: boolean };

export function readConfig(script: HTMLScriptElement | null): TrailConfig | null {
  if (!script) return null;
  const site = script.getAttribute("data-site")?.trim();
  if (!site) return null;

  const source = script.src || window.location.href;
  const api = script.getAttribute("data-api")?.trim();
  const origin = new URL(api || source, source).origin;
  return {
    site,
    endpoint: `${origin}/collect`,
    allowLocalhost: script.hasAttribute("data-allow-localhost"),
  };
}

export function shouldSkip(
  allowLocalhost: boolean,
  hostname: string,
  protocol: string,
  webdriver: boolean,
  optedOut: boolean,
): boolean {
  const local = /^(?:localhost|127\.0\.0\.1|\[::1\])$|\.localhost$/i.test(hostname);
  return protocol === "file:" || optedOut || webdriver || (local && !allowLocalhost);
}

