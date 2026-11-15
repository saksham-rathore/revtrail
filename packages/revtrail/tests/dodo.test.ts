import { afterEach, describe, expect, it, vi } from "vitest";
import { getVisitorIdFromRequest, withRevtrail } from "../src/dodo";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Dodo attribution helpers", () => {
  it("adds the visitor ID to a new params object and preserves metadata", () => {
    const params = {
      product_cart: [{ product_id: "pdt_example", quantity: 1 }],
      metadata: { order_id: "order_123", trial: true },
    };

    const result = withRevtrail(params, " visitor_123 ");

    expect(result).not.toBe(params);
    expect(result).toEqual({
      product_cart: [{ product_id: "pdt_example", quantity: 1 }],
      metadata: { order_id: "order_123", trial: true, revtrail_vid: "visitor_123" },
    });
    expect(params.metadata).toEqual({ order_id: "order_123", trial: true });
  });

  it("returns the original params and warns once when the visitor ID is missing", () => {
    const params = { metadata: { order_id: "order_123" } };
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    expect(withRevtrail(params)).toBe(params);
    expect(withRevtrail(params, "  ")).toBe(params);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(
      "Revtrail: no visitor id — this payment won't be attributed. Pass trail.visitorId() from the browser.",
    );
  });

  it("preserves a different existing visitor ID and warns once", () => {
    const params = { metadata: { revtrail_vid: "visitor_original", order_id: "order_123" } };
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const result = withRevtrail(params, "visitor_new");
    const again = withRevtrail(params, "visitor_another");

    expect(result).not.toBe(params);
    expect(result.metadata).toEqual(params.metadata);
    expect(again.metadata).toEqual(params.metadata);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("reads the visitor ID from JSON, then the header, then the cookie", async () => {
    await expect(
      getVisitorIdFromRequest(
        new Request("https://example.test/checkout", {
          method: "POST",
          headers: { "content-type": "application/json", "x-revtrail-vid": "header_123" },
          body: JSON.stringify({ revtrail_vid: " body_123 " }),
        }),
      ),
    ).resolves.toBe("body_123");

    await expect(
      getVisitorIdFromRequest(
        new Request("https://example.test/checkout", {
          headers: { "x-revtrail-vid": " header_123 ", cookie: "rt_vid=cookie_123" },
        }),
      ),
    ).resolves.toBe("header_123");

    await expect(
      getVisitorIdFromRequest(
        new Request("https://example.test/checkout", {
          headers: { cookie: "theme=dark; rt_vid=cookie%20123; other=1" },
        }),
      ),
    ).resolves.toBe("cookie 123");
  });

  it("returns null when no supported visitor ID source is present", async () => {
    await expect(
      getVisitorIdFromRequest(new Request("https://example.test/checkout")),
    ).resolves.toBeNull();
  });
});
