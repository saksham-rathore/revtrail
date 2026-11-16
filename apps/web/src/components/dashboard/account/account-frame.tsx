"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  ArrowLeftIcon,
  KeyIcon,
  ThemeToggle,
  ToastProvider,
  TrailMark,
} from "@/components/dashboard/ui";
import styles from "./account-frame.module.css";

const items = [
  { href: "/dashboard/account", label: "Profile & security", icon: "user" },
  { href: "/dashboard/account/api-keys", label: "API keys", icon: "key" },
  { href: "/dashboard/account/billing", label: "Billing", icon: "card" },
] as const;

/** Standalone account chrome: top bar, section nav and a toast host. */
export function AccountFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <ToastProvider>
      <div className={styles.screen}>
        <header className={styles.topbar}>
          <div className={styles.left}>
            <Link href="/dashboard" className={styles.back}>
              <ArrowLeftIcon />
              <span>Back to dashboard</span>
            </Link>
            <span className={styles.crumb} aria-hidden="true">
              <TrailMark /> Account
            </span>
          </div>
          <span className={styles.theme}>
            <ThemeToggle compact />
          </span>
        </header>
        <div className={styles.body}>
          <nav className={styles.nav} aria-label="Account sections">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={pathname === item.href ? "page" : undefined}
              >
                <NavIcon name={item.icon} />
                {item.label}
              </Link>
            ))}
          </nav>
          <main className={styles.main}>{children}</main>
        </div>
      </div>
    </ToastProvider>
  );
}

function NavIcon({ name }: { name: "user" | "key" | "card" }) {
  if (name === "key") return <KeyIcon />;
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === "user" ? (
        <>
          <circle cx="10" cy="7" r="3" />
          <path d="M4 16.5c.6-3 3-4.5 6-4.5s5.4 1.5 6 4.5" />
        </>
      ) : (
        <>
          <rect x="3" y="5" width="14" height="10" rx="2" />
          <path d="M3 8.5h14M6.5 12h2.5" />
        </>
      )}
    </svg>
  );
}

/** Page title block used at the top of each account page. */
export function AccountHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className={styles.heading}>
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </div>
  );
}
