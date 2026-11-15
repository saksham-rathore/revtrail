import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockEq, mockGetDb, mockSelect, mockFrom, mockWhere, mockLimit } = vi.hoisted(() => ({
  mockEq: vi.fn((column: unknown, value: unknown) => ({ column, value })),
  mockGetDb: vi.fn(),
  mockSelect: vi.fn(),
  mockFrom: vi.fn(),
  mockWhere: vi.fn(),
  mockLimit: vi.fn(),
}));

vi.mock("@revtrail/db", () => ({ eq: mockEq }));
vi.mock("@revtrail/db/schema", () => ({ sites: { id: "sites.id" } }));
vi.mock("@/lib/db", () => ({ getDb: mockGetDb }));
vi.mock("@/lib/queries/sites", () => ({ findOwnedSite: vi.fn(), listSites: vi.fn() }));

import { getDemoSite } from "@/lib/site-access";

describe("getDemoSite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const query = { from: mockFrom, where: mockWhere, limit: mockLimit };
    mockSelect.mockReturnValue(query);
    mockFrom.mockReturnValue(query);
    mockWhere.mockReturnValue(query);
    mockGetDb.mockResolvedValue({ select: mockSelect });
  });

  it("only queries the fixed site_demo row", async () => {
    const site = { id: "site_demo", name: "Acme Analytics (demo)" };
    mockLimit.mockResolvedValue([site]);

    await expect(getDemoSite()).resolves.toBe(site);

    expect(mockSelect).toHaveBeenCalledOnce();
    expect(mockWhere).toHaveBeenCalledOnce();
    expect(mockEq).toHaveBeenCalledOnce();
    expect(mockEq).toHaveBeenCalledWith("sites.id", "site_demo");
  });

  it("returns null while the demo row is missing", async () => {
    mockLimit.mockResolvedValue([]);

    await expect(getDemoSite()).resolves.toBeNull();
    expect(mockEq).toHaveBeenCalledWith("sites.id", "site_demo");
  });
});
