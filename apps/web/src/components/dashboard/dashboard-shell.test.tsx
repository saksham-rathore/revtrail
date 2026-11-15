import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/demo",
  useRouter: () => ({ replace: vi.fn() }),
}));
vi.mock("@/components/sign-out-button", () => ({ SignOutButton: () => null }));

import { DashboardShell } from "@/components/dashboard/dashboard-shell";

describe("DashboardShell demo mode", () => {
  it("renders the public dashboard without signed-in user props", () => {
    const html = renderToStaticMarkup(
      <DashboardShell
        demoMode={true}
        site={{ id: "site_demo", name: "Acme Analytics (demo)", domain: "demo.revtrail.app" }}
      >
        <p>Overview content</p>
      </DashboardShell>,
    );

    expect(html).toContain("Acme Analytics (demo)");
    expect(html).toContain("You&#x27;re viewing a live demo with sample data");
    expect(html).toContain('href="/signup"');
    expect(html).toContain('href="/demo/realtime"');
    expect(html).toContain('href="/demo/sources"');
    expect(html).toContain('href="/demo/events"');
    expect(html).toContain('href="/demo/revenue"');
    expect(html).not.toContain("user-menu");
    expect(html).not.toContain("Account settings");
    expect(html).not.toContain('href="/dashboard/site_demo"');
    expect(html).not.toContain("Soon");
  });
});
