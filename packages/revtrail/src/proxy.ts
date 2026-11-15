export type RevtrailProxyOptions = {
  trackerUrl: string;
  proxyPath?: string;
};

const PROXY_TIMEOUT_MS = 3_000;
const SCRIPT_CACHE_CONTROL = "public, max-age=3600";

function trackerEndpoint(trackerUrl: string, path: string): string {
  return `${trackerUrl.replace(/\/+$/, "")}${path}`;
}

function normalizeProxyPath(proxyPath: string): string {
  const path = proxyPath.trim().replace(/^\/+|\/+$/g, "");
  return path ? `/${path}` : "";
}

function firstHeaderValue(headers: Headers, ...names: string[]): string | undefined {
  for (const name of names) {
    const value = headers.get(name)?.trim();
    if (value) return value;
  }
  return undefined;
}

function cityHint(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function responseWithCache(response: Response): Response {
  const headers = new Headers();
  const contentType = response.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);
  headers.set("cache-control", SCRIPT_CACHE_CONTROL);
  return new Response(response.body, { status: response.status, headers });
}

export function createRevtrailProxy({ trackerUrl, proxyPath = "/_rt" }: RevtrailProxyOptions) {
  const scriptUrl = trackerEndpoint(trackerUrl, "/trail.js");
  const collectUrl = trackerEndpoint(trackerUrl, "/collect");
  const basePath = normalizeProxyPath(proxyPath);

  return {
    async GET(request: Request): Promise<Response> {
      if (new URL(request.url).pathname !== `${basePath}/script.js`) {
        return new Response(null, { status: 404 });
      }

      try {
        return responseWithCache(await fetch(scriptUrl));
      } catch {
        return new Response("Tracker unavailable", { status: 502 });
      }
    },

    async POST(request: Request): Promise<Response> {
      if (new URL(request.url).pathname !== `${basePath}/collect`) {
        return new Response(null, { status: 404 });
      }

      const headers = new Headers();
      const userAgent = request.headers.get("user-agent");
      if (userAgent !== null) headers.set("user-agent", userAgent);

      const forwardedFor = request.headers.get("x-forwarded-for")?.split(",", 1)[0]?.trim();
      const clientIp =
        forwardedFor || firstHeaderValue(request.headers, "x-real-ip", "cf-connecting-ip");
      if (clientIp) headers.set("x-revtrail-client-ip", clientIp);

      const country = firstHeaderValue(request.headers, "x-vercel-ip-country", "cf-ipcountry");
      if (country) headers.set("x-revtrail-country", country);
      const region = firstHeaderValue(request.headers, "x-vercel-ip-country-region");
      if (region) headers.set("x-revtrail-region", region);
      const city = cityHint(firstHeaderValue(request.headers, "x-vercel-ip-city"));
      if (city) headers.set("x-revtrail-city", city);

      const contentType = request.headers.get("content-type");
      if (contentType) headers.set("content-type", contentType);

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), PROXY_TIMEOUT_MS);
      try {
        const body = await request.arrayBuffer();
        const response = await fetch(collectUrl, {
          method: "POST",
          headers,
          body,
          signal: controller.signal,
        });
        return new Response(null, { status: response.status });
      } catch {
        return new Response(null, { status: 202 });
      } finally {
        clearTimeout(timeout);
      }
    },
  };
}

export type RevtrailScriptPropsOptions = {
  site: string;
  proxyPath?: string;
};

export function revtrailScriptProps({ site, proxyPath = "/_rt" }: RevtrailScriptPropsOptions) {
  const basePath = normalizeProxyPath(proxyPath);
  return {
    src: `${basePath}/script.js`,
    "data-site": site,
    "data-api": basePath || "/",
  };
}
