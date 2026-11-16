"use client";

import { Inter } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import styles from "@/components/auth/auth.module.css";
import { AuthVisual } from "@/components/auth/auth-visual";
import { ThemeToggle } from "@/components/theme/theme-toggle";

const authFont = Inter({ subsets: ["latin"], variable: "--font-auth", display: "swap" });

type AuthPageProps = {
  title: string;
  description: string;
  /** Optional status glyph shown above the title (confirmation and error states). */
  icon?: "mail" | "check" | "alert";
  /** Secondary navigation shown beneath the form card, e.g. "New here? Create an account". */
  footer?: ReactNode;
  children: ReactNode;
};

const icons = {
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m4 7.5 8 6 8-6" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.5 2.5 2.5 4.5-5" />
    </>
  ),
  alert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5M12 16.5v.01" />
    </>
  ),
};

export function AuthPage({ title, description, icon, footer, children }: AuthPageProps) {
  return (
    <div className={`${styles.shell} ${authFont.variable}`}>
      <section className={styles.formSide}>
        <header className={styles.top}>
          <Link href="/" className={styles.brand} aria-label="Revtrail home">
            <TrailMark />
            revtrail
          </Link>
          <ThemeToggle />
        </header>
        <main className={styles.formWrap}>
          <div className={styles.card}>
            <div className={styles.cardInner}>
              <div className={styles.heading}>
                {icon ? (
                  <span
                    className={styles.icon}
                    data-tone={
                      icon === "check" ? "success" : icon === "alert" ? "danger" : undefined
                    }
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {icons[icon]}
                    </svg>
                  </span>
                ) : null}
                <h1 className={styles.title}>{title}</h1>
                <p className={styles.description}>{description}</p>
              </div>
              <div className={styles.body}>{children}</div>
            </div>
            {footer ? <div className={styles.cardFooter}>{footer}</div> : null}
          </div>
        </main>
      </section>
      <AuthVisual />
    </div>
  );
}

function TrailMark() {
  return (
    <svg className={styles.brandMark} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path
        d="M5 24h8l5-8h8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray=".1 4"
      />
      <circle cx="5" cy="24" r="2.5" fill="currentColor" />
      <path
        d="M24 7v10m0-10 5 2.2-5 2.2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
