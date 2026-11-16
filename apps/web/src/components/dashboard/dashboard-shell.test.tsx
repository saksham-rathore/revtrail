import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const pathnameState = vi.hoisted(() => ({ value: "/demo" }));

vi.mock("next/navigation", () => ({
  usePathname: () => pathnameState.value,
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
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
    expect(html).toContain("Demo · Sample data");
    expect(html).toContain("Explore fictional websites. Realtime activity is simulated.");
    expect(html).toContain('href="/signup"');
    expect(html).toContain("Start for free");
    expect(html).toContain("<h1>Overview</h1>");
    expect(html).toContain("Live");
    expect(html).toContain('href="/demo/realtime"');
    expect(html).toContain('href="/demo/sources"');
    expect(html).toContain('href="/demo/events"');
    expect(html).toContain('href="/demo/revenue"');
    expect(html).not.toContain("user-menu");
    expect(html).not.toContain("Account settings");
    expect(html).not.toContain('href="/dashboard/site_demo"');
    expect(html).not.toContain("Soon");
  });

  it("shows Settings for both demo and real settings routes", () => {
    pathnameState.value = "/demo/settings";
    const demoHtml = renderToStaticMarkup(
      <DashboardShell
        demoMode={true}
        site={{ id: "site_demo", name: "Acme Analytics (demo)", domain: "demo.revtrail.app" }}
      >
        <p>Settings content</p>
      </DashboardShell>,
    );
    expect(demoHtml).toContain("<h1>Settings</h1>");

    pathnameState.value = "/dashboard/site_real/settings";
    const realHtml = renderToStaticMarkup(
      <DashboardShell
        demoMode={false}
        site={{ id: "site_real", name: "Example", domain: "example.test" }}
        sites={[]}
        user={{ name: "Example User", email: "user@example.test" }}
      >
        <p>Settings content</p>
      </DashboardShell>,
    );
    expect(realHtml).toContain("<h1>Settings</h1>");
    pathnameState.value = "/demo";
  });
});
