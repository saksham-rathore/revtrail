"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SignOutButton } from "@/components/sign-out-button";

type SiteSummary = { id: string; name: string; domain: string };

const navigation = [
  { label: "Overview", path: "", icon: "overview" },
  { label: "Realtime", path: "/realtime", icon: "realtime" },
  { label: "Sources", path: "/sources", icon: "sources" },
  { label: "Events", path: "/events", icon: "events" },
  { label: "Revenue", path: "/revenue", icon: "revenue" },
  { label: "Settings", path: "/settings", icon: "settings" },
] as const;

const dateRanges = [
  ["today", "Today"],
  ["yesterday", "Yesterday"],
  ["7d", "Last 7 days"],
  ["30d", "Last 30 days"],
  ["90d", "Last 90 days"],
] as const;

type DashboardShellProps =
  | {
      site: SiteSummary;
      children: React.ReactNode;
      demoMode: true;
      sites?: never;
      user?: never;
    }
  | {
      site: SiteSummary;
      children: React.ReactNode;
      demoMode?: false;
      sites: SiteSummary[];
      user: { name: string; email: string };
    };

export function DashboardShell(props: DashboardShellProps) {
  const { site, children } = props;
  const demoMode = props.demoMode === true;
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const siteBase = demoMode ? "/demo" : `/dashboard/${site.id}`;
  const activePath = pathname === siteBase ? "" : pathname.slice(siteBase.length);
  const activeItem = navigation.find((item) => item.path === activePath) ?? navigation[0];
  const showDateRange = activePath !== "/realtime" && activePath !== "/settings";
  const [range, setRange] = useState("7d");

  // biome-ignore lint/correctness/useExhaustiveDependencies: pathname deliberately re-syncs the range after dashboard navigation.
  useEffect(() => {
    const currentRange = new URLSearchParams(window.location.search).get("range");
    setRange(dateRanges.some(([value]) => value === currentRange) ? (currentRange ?? "7d") : "7d");
  }, [pathname]);

  function changeRange(nextRange: string) {
    setRange(nextRange);
    const params = new URLSearchParams(window.location.search);
    params.set("range", nextRange);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <div className={`revtrail-dashboard dashboard-frame${sidebarOpen ? " sidebar-open" : ""}`}>
      <button
        type="button"
        className="mobile-sidebar-backdrop"
        aria-label="Close navigation"
        onClick={() => setSidebarOpen(false)}
      />
      <aside className="dashboard-sidebar" aria-label="Main navigation">
        <Link
          href={demoMode ? "/demo" : "/dashboard"}
          className="dashboard-brand"
          onClick={() => setSidebarOpen(false)}
        >
          <TrailMark />
          <span>Revtrail</span>
        </Link>

        {demoMode ? (
          <section className="site-switcher demo-site-label" aria-label="Demo site">
            <span className="site-monogram">{site.name.slice(0, 1).toUpperCase()}</span>
            <span className="site-switcher-copy">
              <span className="site-switcher-name">{site.name}</span>
            </span>
          </section>
        ) : (
          <details className="site-switcher-wrap">
            <summary className="site-switcher">
              <span className="site-monogram">{site.name.slice(0, 1).toUpperCase()}</span>
              <span className="site-switcher-copy">
                <span className="site-switcher-name">{site.name}</span>
                <span className="site-switcher-domain">{site.domain}</span>
              </span>
              <Chevron />
            </summary>
            <div className="site-switcher-menu">
              {props.sites.map((item) => (
                <Link
                  className="site-menu-link"
                  aria-current={item.id === site.id ? "page" : undefined}
                  href={`/dashboard/${item.id}`}
                  key={item.id}
                >
                  {item.name}
                </Link>
              ))}
              <div className="site-menu-divider" />
              <Link className="site-menu-link site-menu-add" href="/dashboard/new">
                <PlusIcon /> Add site
              </Link>
            </div>
          </details>
        )}

        <nav className="dashboard-nav">
          {navigation.map((item) => {
            const active = item.path === activePath;
            const className = `dashboard-nav-link${active ? " active" : ""}`;
            return (
              <Link
                className={className}
                aria-current={active ? "page" : undefined}
                href={`${siteBase}${item.path}`}
                key={item.label}
                onClick={() => setSidebarOpen(false)}
              >
                <NavIcon kind={item.icon} /> {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-footer">Simple analytics, thoughtfully measured.</div>
      </aside>

      <div className="dashboard-main">
        {demoMode && (
          <div className="demo-banner">
            <span>You're viewing a live demo with sample data</span>
            <span aria-hidden="true"> — </span>
            <Link href="/signup">
              Start free <span aria-hidden="true">→</span>
            </Link>
          </div>
        )}
        <header className="dashboard-topbar">
          <div className="dashboard-topbar-left">
            <button
              type="button"
              className="mobile-menu-button"
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
            >
              <MenuIcon />
            </button>
            <h1>{activeItem.label}</h1>
          </div>
          <div className="dashboard-topbar-actions">
            {showDateRange && (
              <select
                aria-label="Date range"
                className="range-select"
                value={range}
                onChange={(event) => changeRange(event.target.value)}
              >
                {dateRanges.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            )}
            {!demoMode && (
              <details className="user-menu">
                <summary className="user-menu-summary">
                  <span className="user-avatar">{initials(props.user.name)}</span>
                  <span className="user-menu-name">{props.user.name}</span>
                  <Chevron />
                </summary>
                <div className="user-menu-panel">
                  <div className="user-menu-identity">
                    <strong>{props.user.name}</strong>
                    <span>{props.user.email}</span>
                  </div>
                  <Link className="site-menu-link" href="/dashboard/account">
                    Account settings
                  </Link>
                  <SignOutButton />
                </div>
              </details>
            )}
          </div>
        </header>
        <main className="dashboard-content">{children}</main>
      </div>
    </div>
  );
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function TrailMark() {
  return (
    <svg className="dashboard-brand-mark" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path
        d="M5 20.5c4.8-.2 5.5-12.4 11.8-12.4 2.5 0 4.4 1.8 4.4 4.2 0 4.7-8.4 4.9-8.4 8.4 0 1.4 1.1 2.3 2.5 2.3 2 0 3.3-1.3 4.7-3.1"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="5" cy="20.5" r="1.6" fill="currentColor" />
      <circle cx="21.2" cy="12.3" r="1.6" fill="currentColor" />
    </svg>
  );
}

function Chevron() {
  return (
    <svg className="chevron" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="m5 7.5 5 5 5-5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M3 5.5h14M3 10h14M3 14.5h14"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function NavIcon({ kind }: { kind: (typeof navigation)[number]["icon"] }) {
  const common = {
    className: "dashboard-nav-icon",
    viewBox: "0 0 20 20",
    fill: "none",
    "aria-hidden": true as const,
  };
  const paths: Record<string, React.ReactNode> = {
    overview: (
      <>
        <rect x="3" y="3" width="5.5" height="5.5" rx="1.1" />
        <rect x="11.5" y="3" width="5.5" height="5.5" rx="1.1" />
        <rect x="3" y="11.5" width="5.5" height="5.5" rx="1.1" />
        <rect x="11.5" y="11.5" width="5.5" height="5.5" rx="1.1" />
      </>
    ),
    realtime: (
      <>
        <path d="M3 10h3l2-5 4 10 2-5h3" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
    sources: (
      <>
        <circle cx="10" cy="10" r="6.8" />
        <path d="M10 3.2v6.2l4.4 4.4" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
    events: (
      <>
        <path d="M4 4.2h12M4 8h12M4 11.8h8M4 15.6h8" strokeLinecap="round" />
        <circle cx="15.4" cy="14.7" r="2" />
      </>
    ),
    revenue: (
      <>
        <path
          d="M10 3v14M13 6.2c-.5-.8-1.6-1.2-3-1.2-1.7 0-3 .9-3 2.2 0 3.4 6 .9 6 4.6 0 1.4-1.3 2.4-3.2 2.4-1.5 0-2.8-.5-3.5-1.5"
          strokeLinecap="round"
        />
      </>
    ),
    settings: (
      <>
        <circle cx="10" cy="10" r="2.6" />
        <path
          d="m16.4 11.7 1.1.9-1.4 2.4-1.4-.5c-.5.4-.9.6-1.5.8l-.3 1.5h-2.8l-.3-1.5c-.6-.2-1-.4-1.5-.8l-1.4.5-1.4-2.4 1.1-.9a6 6 0 0 1 0-1.6l-1.1-.9 1.4-2.4 1.4.5c.5-.4.9-.6 1.5-.8l.3-1.5h2.8l.3 1.5c.6.2 1 .4 1.5.8l1.4-.5 1.4 2.4-1.1.9c.1.5.1 1.1 0 1.6Z"
          strokeLinejoin="round"
        />
      </>
    ),
  };

  return (
    <svg {...common} aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
        {paths[kind]}
      </g>
    </svg>
  );
}
