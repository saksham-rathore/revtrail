import { afterEach, describe, expect, it, vi } from "vitest";
import { createRevtrailProxy, revtrailScriptProps } from "../src/next";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Next.js first-party proxy", () => {
  it("serves the tracker script with its content type and edge cache header", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response("window.trail = {};", {
          headers: { "content-type": "application/javascript; charset=utf-8" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { GET } = createRevtrailProxy({ trackerUrl: "https://e.revtrail.app/" });

    const response = await GET(new Request("https://myapp.com/_rt/script.js"));

    expect(fetchMock).toHaveBeenCalledWith("https://e.revtrail.app/trail.js");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/javascript; charset=utf-8");
    expect(response.headers.get("cache-control")).toBe("public, max-age=3600");
    expect(await response.text()).toBe("window.trail = {};");
  });

  it("forwards collection body, user agent, client IP, and available geo hints", async () => {
    const fetchMock = vi.fn(async () => new Response("accepted", { status: 202 }));
    vi.stubGlobal("fetch", fetchMock);
    const { POST } = createRevtrailProxy({ trackerUrl: "https://e.revtrail.app" });
    const body = JSON.stringify({ site: "site_test" });

    const response = await POST(
      new Request("https://myapp.com/_rt/collect", {
        method: "POST",
        headers: {
          "content-type": "text/plain",
          "user-agent": "Example Browser/1.0",
          "x-forwarded-for": "203.0.113.8, 198.51.100.10",
          "x-real-ip": "192.0.2.5",
          "x-vercel-ip-country": "IN",
          "x-vercel-ip-country-region": "KA",
          "x-vercel-ip-city": "Bengaluru%20Urban",
        },
        body,
      }),
    );

    const [url, init] = fetchMock.mock.calls[0]!;
    const forwardedHeaders = new Headers(init?.headers);
    expect(url).toBe("https://e.revtrail.app/collect");
    expect(init?.method).toBe("POST");
    expect(await new Response(init?.body).text()).toBe(body);
    expect(forwardedHeaders.get("user-agent")).toBe("Example Browser/1.0");
    expect(forwardedHeaders.get("x-revtrail-client-ip")).toBe("203.0.113.8");
    expect(forwardedHeaders.get("x-revtrail-country")).toBe("IN");
    expect(forwardedHeaders.get("x-revtrail-region")).toBe("KA");
    expect(forwardedHeaders.get("x-revtrail-city")).toBe("Bengaluru Urban");
    expect(response.status).toBe(202);
    expect(await response.text()).toBe("");
  });

  it("returns 202 when the collection service is unavailable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network unavailable");
      }),
    );
    const { POST } = createRevtrailProxy({ trackerUrl: "https://e.revtrail.app" });

    const response = await POST(
      new Request("https://myapp.com/_rt/collect", { method: "POST", body: "{}" }),
    );

    expect(response.status).toBe(202);
    expect(await response.text()).toBe("");
  });

  it("falls back from a missing X-Forwarded-For header to X-Real-IP", async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 202 }));
    vi.stubGlobal("fetch", fetchMock);
    const { POST } = createRevtrailProxy({ trackerUrl: "https://e.revtrail.app" });

    await POST(
      new Request("https://myapp.com/_rt/collect", {
        method: "POST",
        headers: { "x-real-ip": "203.0.113.15", "cf-connecting-ip": "198.51.100.10" },
        body: "{}",
      }),
    );

    const [, init] = fetchMock.mock.calls[0]!;
    expect(new Headers(init?.headers).get("x-revtrail-client-ip")).toBe("203.0.113.15");
  });

  it("returns 404 for paths outside the proxy endpoints", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { GET, POST } = createRevtrailProxy({ trackerUrl: "https://e.revtrail.app" });

    expect((await GET(new Request("https://myapp.com/_rt/other"))).status).toBe(404);
    expect(
      (await POST(new Request("https://myapp.com/_rt/other", { method: "POST", body: "{}" })))
        .status,
    ).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("builds script props for the default and a custom proxy path", () => {
    expect(revtrailScriptProps({ site: "site_test" })).toEqual({
      src: "/_rt/script.js",
      "data-site": "site_test",
      "data-api": "/_rt",
    });
    expect(revtrailScriptProps({ site: "site_test", proxyPath: "/internal/revtrail/" })).toEqual({
      src: "/internal/revtrail/script.js",
      "data-site": "site_test",
      "data-api": "/internal/revtrail",
    });
  });

  it("accepts a custom mounted proxy path", async () => {
    const fetchMock = vi.fn(async () => new Response("script"));
    vi.stubGlobal("fetch", fetchMock);
    const { GET } = createRevtrailProxy({
      trackerUrl: "https://e.revtrail.app",
      proxyPath: "/internal/revtrail/",
    });

    const response = await GET(new Request("https://myapp.com/internal/revtrail/script.js"));

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledWith("https://e.revtrail.app/trail.js");
  });
});
