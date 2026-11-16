import { Inter, JetBrains_Mono } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import { MarketingProvider } from "@/components/marketing/marketing-provider";
import { SiteHeader } from "@/components/marketing/site-header";

const bodyFont = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const monoFont = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export function MarketingFrame({ children }: { children: ReactNode }) {
  return (
    <div className={`mk ${bodyFont.variable} ${monoFont.variable}`}>
      <MarketingProvider>
        <SiteHeader />
        {children}
        <SiteFooter />
      </MarketingProvider>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="mk-footer">
      <div className="mk-footer-inner mk-wrap">
        <div className="mk-footer-brand-block">
          <Link className="mk-brand" href="/">
            <TrailMark />
            <span>revtrail</span>
          </Link>
          <p>Know what brought the customer. Keep the useful signal, leave the noise.</p>
        </div>
        <FooterColumn title="Product">
          <Link href="/demo">Live demo</Link>
          <Link href="/#pricing">Pricing</Link>
          <Link href="/signup">Start free</Link>
        </FooterColumn>
        <FooterColumn title="Docs">
          <Link href="/docs">Getting started</Link>
          <Link href="/docs/mcp">MCP server</Link>
          <Link href="/docs/revenue">Revenue attribution</Link>
          <Link href="/docs/proxying">First-party proxy</Link>
        </FooterColumn>
        <FooterColumn title="Company">
          <Link href="/privacy">Privacy</Link>
          <Link href="/docs/faq">FAQ</Link>
          <a href="https://github.com/Piyushrathoree/traceitwell" target="_blank" rel="noreferrer">
            GitHub <ExternalIcon />
          </a>
        </FooterColumn>
      </div>
      <div className="mk-footer-bottom mk-wrap">
        <span>© {new Date().getFullYear()} Revtrail</span>
        <span>Analytics for the path from visit to payment.</span>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <nav className="mk-footer-column" aria-label={`${title} links`}>
      <h2>{title}</h2>
      {children}
    </nav>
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

function ExternalIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M6 3.5h6.5V10M12 4 5.5 10.5M11 9.5v3h-7v-7h3"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
