import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetDemoSite, mockGetCachedDemoRealtime, mockLimitDemoApiRequest } = vi.hoisted(() => ({
  mockGetDemoSite: vi.fn(),
  mockGetCachedDemoRealtime: vi.fn(),
  mockLimitDemoApiRequest: vi.fn(),
}));

vi.mock("@/lib/site-access", () => ({ getDemoSite: mockGetDemoSite }));
vi.mock("@/lib/demo-data", () => ({ getCachedDemoRealtime: mockGetCachedDemoRealtime }));
vi.mock("@/lib/demo-rate-limit", () => ({ limitDemoApiRequest: mockLimitDemoApiRequest }));

import { GET } from "@/app/api/demo/realtime/route";

describe("GET /api/demo/realtime", () => {
  const demoSite = {
    id: "site_demo",
    name: "Acme Analytics (demo)",
    domain: "demo.revtrail.app",
    timezone: "America/New_York",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockLimitDemoApiRequest.mockResolvedValue(null);
    mockGetDemoSite.mockResolvedValue(demoSite);
    mockGetCachedDemoRealtime.mockResolvedValue({ onlineVisitors: 3, events: [] });
  });

  it("ignores user-supplied site ids and returns only the demo snapshot", async () => {
    const request = new Request("https://revtrail.test/api/demo/realtime?site=site_customer");
    const response = await GET(request);

    expect(response.status).toBe(200);
    expect(mockGetDemoSite).toHaveBeenCalledOnce();
    expect(mockGetDemoSite).toHaveBeenCalledWith();
    expect(mockGetCachedDemoRealtime).toHaveBeenCalledOnce();
    expect(mockGetCachedDemoRealtime).toHaveBeenCalledWith(demoSite);
    expect(response.headers.get("Cache-Control")).toContain("s-maxage=15");
    await expect(response.json()).resolves.toEqual({ onlineVisitors: 3, events: [] });
  });
});
