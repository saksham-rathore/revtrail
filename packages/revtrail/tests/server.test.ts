import { afterEach, describe, expect, it, vi } from "vitest";
import { createRevtrail, RevtrailHttpError, type TrailPayload } from "../src/server";

const payload: TrailPayload = {
  siteId: "site_test",
  visitorId: "visitor_test",
  amount: 1299,
  currency: "USD",
  paymentId: "pay_123",
  kind: "purchase",
  occurredAt: "2026-11-15T08:00:00.000Z",
};

const customPayload = {
  siteId: "site_test",
  visitorId: "visitor_test",
  name: "checkout_started",
  props: { plan: "starter" },
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("server revenue client", () => {
  it("posts the revenue payload with Bearer authentication", async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 202 }));
    vi.stubGlobal("fetch", fetchMock);
    const client = createRevtrail({ apiKey: "rv_test_key", baseUrl: "https://api.test/" });

    await client.revenue(payload);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://api.test/api/v1/revenue");
    expect(init).toMatchObject({
      method: "POST",
      headers: {
        Authorization: "Bearer rv_test_key",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
  });

  it("retries one time after a 5xx response", async () => {
    const fetchMock = vi
      .fn<() => Promise<Response>>()
      .mockResolvedValueOnce(new Response(null, { status: 500, statusText: "Server Error" }))
      .mockResolvedValueOnce(new Response(null, { status: 202 }));
    vi.stubGlobal("fetch", fetchMock);
    const client = createRevtrail({ apiKey: "rv_test_key" });

    await expect(client.revenue(payload)).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does not retry a 400 response and throws a typed HTTP error", async () => {
    const fetchMock = vi.fn(
      async () => new Response(null, { status: 400, statusText: "Bad Request" }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createRevtrail({ apiKey: "rv_test_key" });
    const request = client.revenue(payload);

    await expect(request).rejects.toBeInstanceOf(RevtrailHttpError);
    await expect(request).rejects.toMatchObject({ status: 400 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("posts custom events with a generated event ID", async () => {
    vi.stubGlobal("crypto", { randomUUID: () => "d7271ee5-8d75-41f5-a0e2-5fd4a87ac342" });
    const fetchMock = vi.fn(async () => new Response(null, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    const client = createRevtrail({ apiKey: "rv_test_key", baseUrl: "https://api.test/" });

    await client.track(customPayload);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://api.test/api/v1/events");
    expect(init).toMatchObject({
      method: "POST",
      headers: {
        Authorization: "Bearer rv_test_key",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ...customPayload, eventId: "d7271ee5-8d75-41f5-a0e2-5fd4a87ac342" }),
    });
  });

  it("keeps the generated event ID stable across a retry", async () => {
    vi.stubGlobal("crypto", { randomUUID: () => "a3188519-bdcf-4f8a-8ac5-8de5518a61e4" });
    const fetchMock = vi
      .fn<() => Promise<Response>>()
      .mockResolvedValueOnce(new Response(null, { status: 503, statusText: "Unavailable" }))
      .mockResolvedValueOnce(new Response(null, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    const client = createRevtrail({ apiKey: "rv_test_key" });

    await expect(client.track(customPayload)).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const firstBody = JSON.parse(fetchMock.mock.calls[0]![1]!.body as string);
    const retryBody = JSON.parse(fetchMock.mock.calls[1]![1]!.body as string);
    expect(retryBody).toEqual(firstBody);
    expect(retryBody.eventId).toBe("a3188519-bdcf-4f8a-8ac5-8de5518a61e4");
  });

  it("posts batches and fills only missing event IDs", async () => {
    vi.stubGlobal("crypto", { randomUUID: () => "a3188519-bdcf-4f8a-8ac5-8de5518a61e4" });
    const fetchMock = vi.fn(async () => new Response(null, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    const client = createRevtrail({ apiKey: "rv_test_key" });
    const suppliedEventId = "d7271ee5-8d75-41f5-a0e2-5fd4a87ac342";

    await client.trackBatch([
      customPayload,
      { ...customPayload, eventId: suppliedEventId, name: "invoice_paid" },
    ]);

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://revtrail.app/api/v1/events");
    expect(JSON.parse(init!.body as string)).toEqual({
      events: [
        { ...customPayload, eventId: "a3188519-bdcf-4f8a-8ac5-8de5518a61e4" },
        { ...customPayload, eventId: suppliedEventId, name: "invoice_paid" },
      ],
    });
  });
});
