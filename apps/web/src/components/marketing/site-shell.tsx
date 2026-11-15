import Link from "next/link";

export function MarketingFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="marketing-site">
      <SiteHeader />
      {children}
      <SiteFooter />
    </div>
  );
}

export function SiteHeader() {
  return (
    <header className="marketing-header">
      <div className="marketing-header-inner">
        <Link className="brand-link" href="/" aria-label="Revtrail home">
          <TrailMark />
          <span>Revtrail</span>
        </Link>
        <nav className="header-nav" aria-label="Main navigation">
          <Link href="/docs">Docs</Link>
          <Link href="/demo">Demo</Link>
          <Link href="/login">Log in</Link>
          <Link className="button button-small" href="/signup">
            Start free
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="marketing-footer">
      <div className="footer-inner">
        <Link className="brand-link footer-brand" href="/">
          <TrailMark />
          <span>Revtrail</span>
        </Link>
        <p>Simple analytics for the people building the web.</p>
        <nav className="footer-nav" aria-label="Footer navigation">
          <Link href="/docs">Docs</Link>
          <Link href="/demo">Demo</Link>
          <Link href="/login">Login</Link>
          <Link href="/privacy">Privacy</Link>
        </nav>
      </div>
    </footer>
  );
}

export function TrailMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path
        d="M8 23.5 15.7 8l8.2 15.5"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="23.5" r="3" fill="currentColor" />
      <circle cx="15.7" cy="8" r="3" fill="currentColor" />
      <circle cx="23.9" cy="23.5" r="3" fill="currentColor" />
    </svg>
  );
}
