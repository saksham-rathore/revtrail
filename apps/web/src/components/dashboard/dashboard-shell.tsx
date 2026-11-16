"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { OverviewLivePill } from "@/components/dashboard/overview/overview-live-pill";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme";
import styles from "./dashboard-shell.module.css";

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
  const [collapsed, setCollapsed] = useState(false);
  const siteBase = demoMode ? "/demo" : `/dashboard/${site.id}`;
  const activePath = pathname === siteBase ? "" : pathname.slice(siteBase.length);
  const activeItem =
    navigation.find((item) => item.path === activePath) ??
    navigation
      .filter((item) => item.path !== "" && activePath.startsWith(`${item.path}/`))
      .sort((left, right) => right.path.length - left.path.length)[0] ??
    navigation[0];
  const showDateRange = activePath !== "/realtime" && activePath !== "/settings";
  const [range, setRange] = useState("7d");
  const [search, setSearch] = useState("");

  // biome-ignore lint/correctness/useExhaustiveDependencies: pathname deliberately re-syncs the range after dashboard navigation.
  useEffect(() => {
    const currentRange = new URLSearchParams(window.location.search).get("range");
    setRange(dateRanges.some(([value]) => value === currentRange) ? (currentRange ?? "7d") : "7d");
  }, [pathname]);

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (window.innerWidth <= 740) setSidebarOpen(true);
        window.setTimeout(
          () =>
            document.querySelector<HTMLInputElement>('input[aria-label="Search pages"]')?.focus(),
          0,
        );
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [sidebarOpen]);

  function changeRange(nextRange: string) {
    setRange(nextRange);
    const params = new URLSearchParams(window.location.search);
    params.set("range", nextRange);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <div className={styles.frame} data-collapsed={collapsed} data-sidebar-open={sidebarOpen}>
      <button
        type="button"
        className={styles.mobileBackdrop}
        aria-label="Close navigation"
        onClick={() => setSidebarOpen(false)}
        tabIndex={sidebarOpen ? 0 : -1}
      />

      <aside className={styles.sidebar} aria-label="Main navigation">
        <div className={styles.sidebarTop} hidden>
          <Link
            href={demoMode ? "/demo" : "/dashboard"}
            className={styles.brand}
            onClick={() => setSidebarOpen(false)}
            aria-label="Revtrail dashboard"
          >
            <TrailMark />
            <span className={styles.brandName}>Revtrail</span>
          </Link>
          <button
            type="button"
            className={styles.collapseButton}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setCollapsed((current) => !current)}
          >
            <CollapseIcon collapsed={collapsed} />
          </button>
        </div>

        {demoMode ? (
          <section className={styles.demoSite} aria-label="Demo site">
            <SiteMark domain={site.domain} name={site.name} useFavicon={false} />
            <span className={styles.siteCopy}>
              <strong>{site.name}</strong>
              <span>{site.domain}</span>
            </span>
          </section>
        ) : (
          <details className={styles.siteMenu}>
            <summary
              className={styles.siteSummary}
              aria-label={`Switch site, current site ${site.name}`}
            >
              <SiteMark domain={site.domain} name={site.name} />
              <span className={styles.siteCopy}>
                <strong>{site.name}</strong>
                <span>{site.domain}</span>
              </span>
              <ChevronIcon className={styles.chevron} />
            </summary>
            <div className={styles.popover}>
              {props.sites.map((item) => (
                <Link
                  className={styles.popoverLink}
                  aria-current={item.id === site.id ? "page" : undefined}
                  href={`/dashboard/${item.id}`}
                  key={item.id}
                >
                  <SiteMark domain={item.domain} name={item.name} />
                  <span>{item.name}</span>
                </Link>
              ))}
              <div className={styles.popoverRule} />
              <Link className={styles.popoverLink} href="/dashboard/new">
                <PlusIcon />
                <span>Add site</span>
              </Link>
            </div>
          </details>
        )}

        <label className={styles.searchRow}>
          <span>⌕</span>
          <input
            aria-label="Search pages"
            placeholder="Search pages"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <kbd>⌘K</kbd>
        </label>
        <Link className={styles.navLink} href="/dashboard">
          <span className={styles.navIcon}>⌂</span>
          <span className={styles.navLabel}>All websites</span>
        </Link>
        <nav className={styles.navigation} aria-label="Dashboard">
          {navigation
            .filter((item) => item.path !== "/settings")
            .map((item) => {
              const active = item.path === activePath;
              return (
                <Link
                  className={styles.navLink}
                  aria-label={item.label}
                  aria-current={active ? "page" : undefined}
                  href={siteBase + item.path}
                  key={item.label}
                  title={collapsed ? item.label : undefined}
                  onClick={() => setSidebarOpen(false)}
                >
                  <NavIcon kind={item.icon} />
                  <span className={styles.navLabel}>{item.label}</span>
                </Link>
              );
            })}
        </nav>

        <div className={styles.sidebarBottom}>
          {demoMode ? (
            <section className={styles.demoCard} aria-label="Demo sample data">
              <span className={styles.demoCardTitle}>Demo · Sample data</span>
              <p>Explore fictional websites. Realtime activity is simulated.</p>
              <Link className={styles.demoCta} href="/signup">
                <span>Start for free</span>
              </Link>
            </section>
          ) : (
            <details className={styles.userMenu}>
              <summary className={styles.userSummary}>
                <span className={styles.userAvatar}>{initials(props.user.name)}</span>
                <span className={styles.userCopy}>
                  <strong>{props.user.name}</strong>
                  <span>{props.user.email}</span>
                </span>
                <ChevronIcon className={styles.chevron} />
              </summary>
              <div className={styles.userPopover}>
                <ThemeToggle />
                <Link className={styles.popoverLink} href="/dashboard/account">
                  Account settings
                </Link>
                <SignOutButton />
              </div>
            </details>
          )}
          <ThemeToggle compact={collapsed} />
          <Link
            className={styles.navLink}
            href={`${siteBase}/settings`}
            aria-current={activePath === "/settings" ? "page" : undefined}
          >
            <NavIcon kind="settings" />
            <span className={styles.navLabel}>Settings</span>
          </Link>
          {demoMode && (
            <Link href="/signup" className={styles.userSummary}>
              <span className={styles.userAvatar} />
              <span className={styles.userCopy}>
                <strong>Explore Revtrail</strong>
                <span>Start tracking your website</span>
              </span>
              <ChevronIcon className={styles.chevron} />
            </Link>
          )}
        </div>
      </aside>

      <div className={styles.main}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <button
              type="button"
              className={styles.mobileMenuButton}
              aria-label="Toggle navigation"
              onClick={() =>
                window.innerWidth <= 740 ? setSidebarOpen(true) : setCollapsed((value) => !value)
              }
            >
              <MenuIcon />
            </button>
            <h1>{activeItem.label}</h1>
            <OverviewLivePill
              apiBasePath={demoMode ? "/api/demo/realtime" : `/api/sites/${site.id}/realtime`}
            />
            {demoMode && <span className={styles.demoTag}>Demo</span>}
          </div>
          <div className={styles.topbarActions}>
            {showDateRange && (
              <label className={styles.rangeControl}>
                <select
                  aria-label="Date range"
                  value={range}
                  onChange={(event) => changeRange(event.target.value)}
                >
                  {dateRanges.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <ChevronIcon className={styles.rangeChevron} />
              </label>
            )}
            {showDateRange && (
              <button
                type="button"
                className={styles.refreshButton}
                aria-label="Choose date range"
                onClick={() =>
                  document
                    .querySelector<HTMLSelectElement>("select[aria-label='Date range']")
                    ?.focus()
                }
              >
                <CalendarIcon />
              </button>
            )}
            <button
              type="button"
              className={styles.refreshButton}
              aria-label="Refresh data"
              title="Refresh data"
              onClick={() => router.refresh()}
            >
              <RefreshIcon />
            </button>
          </div>
        </header>
        <main className={styles.content}>{children}</main>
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

function SiteMark({
  domain,
  name,
  useFavicon = true,
}: {
  domain: string;
  name: string;
  useFavicon?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={styles.siteMark} aria-hidden="true">
      {useFavicon && !failed ? (
        <Image
          src={`https://icons.duckduckgo.com/ip3/${encodeURIComponent(domain)}.ico`}
          alt=""
          width={20}
          height={20}
          unoptimized
          onError={() => setFailed(true)}
        />
      ) : (
        <span>{name.slice(0, 1).toUpperCase()}</span>
      )}
    </span>
  );
}

function TrailMark() {
  return (
    <svg className={styles.brandMark} viewBox="0 0 28 28" fill="none" aria-hidden="true">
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

function NavIcon({ kind }: { kind: (typeof navigation)[number]["icon"] }) {
  const common = {
    className: styles.navIcon,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };
  const paths: Record<string, React.ReactNode> = {
    overview: (
      <>
        <rect x="3.5" y="3.5" width="7" height="7" rx="1.6" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="1.6" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1.6" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="1.6" />
      </>
    ),
    realtime: (
      <>
        <circle cx="12" cy="12" r="8.6" />
        <path d="M3.5 12h4l2.2-5 4.1 10 2.3-5h4.4" />
      </>
    ),
    sources: (
      <>
        <circle cx="12" cy="12" r="8.6" />
        <path d="M3.8 12h16.4M12 3.4c2.1 2.3 3.2 5.2 3.2 8.6s-1.1 6.3-3.2 8.6c-2.1-2.3-3.2-5.2-3.2-8.6s1.1-6.3 3.2-8.6Z" />
      </>
    ),
    events: (
      <>
        <path d="M8 7h11M8 12h8M8 17h11" />
        <circle cx="5" cy="7" r="1" />
        <circle cx="5" cy="12" r="1" />
        <circle cx="5" cy="17" r="1" />
      </>
    ),
    revenue: (
      <>
        <circle cx="12" cy="12" r="8.6" />
        <path d="M14.8 9.1c-.5-.8-1.5-1.2-2.8-1.2-1.6 0-2.7.8-2.7 2s1 1.7 2.7 2.1 2.7 1 2.7 2.2-1.1 2.1-2.8 2.1c-1.3 0-2.4-.5-3-1.4M12 6.4v11.2" />
      </>
    ),
    settings: (
      <>
        <path d="M12 8.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2Z" />
        <path
          d="m19.4 15 .1.1a1.8 1.8 0 0 1-2.6 2.6l-.1-.1a1.8 1.8 0 0 0-3.1 1.3v.2a1.8 1.8 0 0 1-3.6 0v-.2A1.8 1.8 0 0 0 7 17.6l-.1.1a1.8 1.8 0 1 1-2.6-2.6l.1-.1A1.8 1.8 0 0 0 3.1 12H3a1.8 1.8 0 0 1 0-3.6h.2a1.8 1.8 0 0 0 1.3-3.1l-.1-.1A1.8 1.8 0 1 1 7 2.6l.1.1a1.8 1.8 0 0 0 3.1-1.3v-.2a1.8 1.8 0 0 1 3.6 0v.2a1.8 1.8 0 0 0 3.1 1.3l.1-.1a1.8 1.8 0 1 1 2.6 2.6l-.1.1a1.8 1.8 0 0 0 1.3 3.1h.2a1.8 1.8 0 0 1 0 3.6h-.2a1.8 1.8 0 0 0-1.3 3.1Z"
          transform="translate(1 2) scale(.91)"
        />
      </>
    ),
  };
  return (
    <svg {...common} aria-hidden="true">
      {paths[kind]}
    </svg>
  );
}

function CollapseIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      {collapsed ? (
        <path d="M7 4.5 12.5 10 7 15.5M3.5 3.5v13" />
      ) : (
        <path d="m13 4.5-5.5 5.5 5.5 5.5M16.5 3.5v13" />
      )}
    </svg>
  );
}

function ChevronIcon({ className }: { className?: string | undefined }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="m5 7.5 5 5 5-5" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg className={styles.smallIcon} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M10 4v12M4 10h12" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M3 5.5h14M3 10h14M3 14.5h14" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="3.1" y="4.2" width="13.8" height="12.3" rx="2.1" />
      <path d="M6.5 2.8v3M13.5 2.8v3M3.2 7.5h13.6" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M16.4 9.1a6.5 6.5 0 0 0-11-3.8L3.7 7M3.6 3.8V7h3.3M3.6 10.9a6.5 6.5 0 0 0 11 3.8l1.7-1.7m.1 3.2v-3.2h-3.3" />
    </svg>
  );
}

function _ArrowIcon() {
  return (
    <svg className={styles.smallIcon} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M4.5 10h10M10.5 5.5 15 10l-4.5 4.5" />
    </svg>
  );
}
