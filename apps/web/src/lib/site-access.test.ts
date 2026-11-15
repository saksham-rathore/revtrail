import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockGetSession,
  mockSelect,
  mockFrom,
  mockWhere,
  mockLimit,
  mockRedirect,
  mockNotFound,
  mockGetDb,
} = vi.hoisted(() => ({
  mockGetSession: vi.fn(),
  mockSelect: vi.fn(),
  mockFrom: vi.fn(),
  mockWhere: vi.fn(),
  mockLimit: vi.fn(),
  mockRedirect: vi.fn(),
  mockNotFound: vi.fn(),
  mockGetDb: vi.fn(),
}));

vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock("next/navigation", () => ({ redirect: mockRedirect, notFound: () => mockNotFound() }));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: mockGetSession } } }));
vi.mock("@/lib/db", () => ({ getDb: mockGetDb }));
vi.mock("@/lib/queries/sites", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/queries/sites")>();
  return { ...original, listSites: vi.fn() };
});

import { requireSite } from "@/lib/site-access";

describe("requireSite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const query = { from: mockFrom, where: mockWhere, limit: mockLimit };
    mockSelect.mockReturnValue(query);
    mockFrom.mockReturnValue(query);
    mockWhere.mockReturnValue(query);
    mockGetDb.mockResolvedValue({ select: mockSelect });
    mockGetSession.mockResolvedValue({ user: { id: "owner_1" } });
  });

  it("returns only a site owned by the signed-in user", async () => {
    const site = { id: "site_1", ownerId: "owner_1" };
    mockLimit.mockResolvedValue([site]);
    await expect(requireSite("site_1")).resolves.toBe(site);
    expect(mockSelect).toHaveBeenCalledOnce();
    expect(mockWhere).toHaveBeenCalledOnce();
    expect(mockLimit).toHaveBeenCalledWith(1);
  });

  it("hides another user's site as not found", async () => {
    mockLimit.mockResolvedValue([]);
    mockNotFound.mockImplementation(() => {
      throw new Error("NOT_FOUND");
    });
    await expect(requireSite("site_private")).rejects.toThrow("NOT_FOUND");
    expect(mockNotFound).toHaveBeenCalledOnce();
  });
});
