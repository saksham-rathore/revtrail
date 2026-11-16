"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ThemeToggle } from "@/components/theme/theme-toggle";

const navigation = [
  ["Product", "/#product"],
  ["How it works", "/#how-it-works"],
  ["Pricing", "/#pricing"],
  ["Docs", "/docs"],
  ["Demo", "/demo"],
] as const;

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 12);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className={`mk-site-header${scrolled ? " is-scrolled" : ""}`}>
      <div className="mk-header-inner">
        <Link className="mk-brand" href="/" aria-label="Revtrail home" onClick={closeMenu}>
          <TrailMark />
          <span>revtrail</span>
        </Link>
        <nav className="mk-desktop-nav" aria-label="Main navigation">
          {navigation.map(([label, href]) => (
            <Link href={href} key={label}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="mk-header-actions">
          <ThemeToggle />
          <Link className="mk-login-link" href="/login">
            Log in
          </Link>
          <Link className="mk-button mk-button-primary mk-header-cta" href="/signup">
            Start free
          </Link>
        </div>
        <button
          className={`mk-mobile-menu-button${menuOpen ? " is-open" : ""}`}
          type="button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="mk-mobile-menu"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <MenuIcon open={menuOpen} />
        </button>
      </div>
      <AnimatePresence initial={false}>
        {menuOpen ? (
          <motion.nav
            id="mk-mobile-menu"
            className="mk-mobile-menu"
            aria-label="Mobile navigation"
            initial={reduceMotion ? false : { opacity: 0, y: -8, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -8, height: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {navigation.map(([label, href]) => (
              <Link href={href} key={label} onClick={closeMenu}>
                {label}
              </Link>
            ))}
            <Link href="/login" onClick={closeMenu}>
              Log in
            </Link>
            <Link className="mk-mobile-menu-cta" href="/signup" onClick={closeMenu}>
              Start free <ArrowIcon />
            </Link>
            <div className="mk-mobile-theme">
              <span>Theme</span>
              <ThemeToggle />
            </div>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

function TrailMark() {
  return (
    <svg className="mk-brand-mark" viewBox="0 0 32 32" fill="none" aria-hidden="true">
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

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg className="mk-menu-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      {open ? (
        <path
          d="m5 5 10 10M15 5 5 15"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M3 6h14M3 10h14M3 14h14"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3.25 8h9.5M8.5 3.75 12.75 8 8.5 12.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
