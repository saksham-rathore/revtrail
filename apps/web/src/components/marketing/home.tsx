import Link from "next/link";
import { CopyButton } from "@/components/marketing/copy-button";
import { getPlanCatalog } from "@/lib/plans";

const scriptTag =
  '<script defer src="https://YOUR_TRACKER_HOST/trail.js" data-site="YOUR_SITE_ID"></script>';
const agentPrompt = `Add Revtrail to this project by placing its analytics script in the root document head or framework root layout. Use the right file for this project, preserve the defer and data-site attributes, and replace the placeholders with the tracker URL and site ID from my Revtrail dashboard.\n\n${scriptTag}`;

const features = [
  {
    icon: "overview",
    title: "A clear overview",
    text: "See pageviews, visits, and the pages people spend time on in one place.",
  },
  {
    icon: "realtime",
    title: "What’s happening now",
    text: "Use Realtime to see activity as events arrive from your site.",
  },
  {
    icon: "sources",
    title: "Where visits begin",
    text: "Follow referrers, campaigns, paid clicks, and AI assistant traffic.",
  },
  {
    icon: "events",
    title: "Events that matter",
    text: "Send your own events with trail.track and properties that fit your product.",
  },
  {
    icon: "context",
    title: "Useful visitor context",
    text: "Understand country, region, city, device, browser, and operating system.",
  },
  {
    icon: "install",
    title: "A small, simple install",
    text: "Add one deferred script, or ask your coding agent to place it for you.",
  },
  {
    icon: "revenue",
    title: "Revenue by source",
    text: "Connect Dodo Payments to see revenue, refunds, and the sources behind each payment.",
  },
  {
    icon: "agents",
    title: "Analytics for AI agents",
    text: "Connect Claude Code, Cursor, or another MCP client with a scoped API key.",
  },
];

const faqs = [
  {
    question: "What does Revtrail track?",
    answer:
      "Pageviews, time on page, referrers, UTM campaign values, supported ad click IDs, custom events, and visitor context such as location and device details.",
  },
  {
    question: "Does Revtrail use cookies?",
    answer:
      "No. Revtrail uses localStorage for an anonymous visitor ID. It does not set an analytics cookie.",
  },
  {
    question: "Are visitor IP addresses stored?",
    answer:
      "No. The collector uses a request IP as a rate-limit key, then discards it; IP addresses are not stored in analytics records.",
  },
  {
    question: "Can I track signups or other actions?",
    answer:
      "Yes. Call trail.track(name, props) for product actions, send trusted server events through the API, or connect Dodo Payments for revenue attribution.",
  },
  {
    question: "Will it work with my framework?",
    answer:
      "The tracker is a script tag, with install examples for HTML, Next.js, React/Vite, Astro, Vue/Nuxt, and WordPress in the docs.",
  },
  {
    question: "Can I look around before signing up?",
    answer: "Yes. The live demo is available at /demo and does not require signup.",
  },
];

export function MarketingHome() {
  return (
    <main>
      <section className="hero-section section-wrap">
        <div className="hero-copy">
          <h1>See what’s happening on your site.</h1>
          <p className="hero-description">
            Simple, privacy-friendly analytics for founders and small teams. Understand visits,
            sources, and the events that matter with one small script.
          </p>
          <div className="hero-actions">
            <Link className="button" href="/signup">
              Start free
            </Link>
            <Link className="button button-quiet" href="/demo">
              See the live demo <ArrowIcon />
            </Link>
          </div>
          <p className="hero-facts">
            <span>~2 KB gzipped</span>
            <span>Loads with defer</span>
            <span>No IP addresses stored</span>
          </p>
        </div>
        <OverviewPreview />
      </section>

      <section className="section-wrap install-section" id="install">
        <div className="section-heading install-heading">
          <h2>From zero to receiving data in 2 minutes.</h2>
          <p>
            Add your site, install the script, and confirm the first event arrives. If you work with
            a coding agent, let it place the snippet.
          </p>
        </div>
        <div className="install-layout">
          <ol className="install-steps">
            <li>
              <span className="step-number">1</span>
              <div>
                <h3>Add your site</h3>
                <p>Create a site in Revtrail and copy its install snippet.</p>
              </div>
            </li>
            <li>
              <span className="step-number">2</span>
              <div>
                <h3>Install in your root head</h3>
                <p>
                  Paste the script tag into your document head, or use the prompt with Claude Code
                  or Cursor.
                </p>
              </div>
            </li>
            <li>
              <span className="step-number">3</span>
              <div>
                <h3>See “Receiving data”</h3>
                <p>
                  Open your site and watch the install status update when the tracker sends its
                  first event.
                </p>
              </div>
            </li>
          </ol>
          <div className="install-example">
            <div className="code-heading">
              <span>
                HTML · inside <code>&lt;head&gt;</code>
              </span>
              <CopyButton value={scriptTag} label="Copy script" />
            </div>
            <pre>
              <code>{scriptTag}</code>
            </pre>
            <p className="code-note">
              Replace the placeholders with the tracker URL and site ID from your dashboard.
            </p>
            <div className="prompt-row">
              <div>
                <strong>Using an AI coding agent?</strong>
                <span>Copy the setup prompt, then paste it into Claude Code or Cursor.</span>
              </div>
              <CopyButton value={agentPrompt} label="Copy prompt for your AI agent" />
            </div>
          </div>
        </div>
      </section>

      <section className="feature-section section-wrap" id="features">
        <div className="section-heading">
          <h2>The signal you came for.</h2>
          <p>Enough context to make a good next decision, without a heavy analytics setup.</p>
        </div>
        <ul className="feature-grid">
          {features.map((feature) => (
            <li className="feature-item" key={feature.title}>
              <FeatureIcon kind={feature.icon} />
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="privacy-section" id="privacy">
        <div className="privacy-inner section-wrap">
          <div className="privacy-copy">
            <h2>Analytics with less personal data.</h2>
            <p>
              Revtrail uses localStorage for an anonymous visitor ID, not cookies. It does not store
              IP addresses. Page URLs are collected without query strings or hashes; only UTM values
              are kept for campaign attribution.
            </p>
            <Link className="text-link" href="/docs/privacy">
              Read how data is handled <ArrowIcon />
            </Link>
          </div>
          <ul className="privacy-facts">
            <li>
              <CheckIcon />
              <span>No analytics cookies</span>
            </li>
            <li>
              <CheckIcon />
              <span>IP addresses are not stored</span>
            </li>
            <li>
              <CheckIcon />
              <span>Non-UTM query strings and hashes are dropped</span>
            </li>
          </ul>
        </div>
      </section>

      <section className="pricing-section section-wrap" id="pricing">
        <div className="section-heading pricing-heading">
          <h2>Room to grow, with a clear price.</h2>
          <p>Early access pricing. Plans differ by monthly event volume and number of sites.</p>
        </div>
        <div className="pricing-grid">
          {getPlanCatalog().map((plan) => (
            <PricingCard
              key={plan.id}
              name={plan.name}
              price={formatPlanPrice(plan.monthlyPriceUsd)}
              events={`${formatPlanLimit(plan.eventsPerMonth)} events / month`}
              sites={`${formatPlanLimit(plan.siteLimit)} ${plan.siteLimit === 1 ? "site" : "sites"}`}
              featured={plan.id === "growth"}
            />
          ))}
        </div>
        <p className="pricing-footnote">Every plan includes all current product features.</p>
      </section>

      <section className="faq-section section-wrap" id="faq">
        <div className="faq-intro">
          <h2>Questions, answered.</h2>
          <p>
            Find setup details in the <Link href="/docs">documentation</Link>, or take a look at the{" "}
            <Link href="/demo">live demo</Link>.
          </p>
        </div>
        <div className="faq-list">
          {faqs.map((faq) => (
            <details className="faq-item" key={faq.question}>
              <summary>
                {faq.question}
                <span aria-hidden="true" />
              </summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="closing-section section-wrap">
        <div>
          <h2>Start with the numbers that matter.</h2>
          <p>Add your first site and see what it’s doing.</p>
        </div>
        <Link className="button" href="/signup">
          Start free
        </Link>
      </section>
    </main>
  );
}

function formatPlanPrice(price: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(price);
}

function formatPlanLimit(value: number): string {
  if (value >= 1_000_000 && value % 1_000_000 === 0) return `${value / 1_000_000}M`;
  if (value >= 1_000 && value % 1_000 === 0) return `${value / 1_000}K`;
  return new Intl.NumberFormat("en-US").format(value);
}

function OverviewPreview() {
  return (
    <figure className="overview-figure" aria-labelledby="overview-caption">
      <div className="overview-window">
        <div className="overview-topbar">
          <div className="overview-title">
            <span className="overview-mark">
              <TrailMiniIcon />
            </span>
            <span>Overview</span>
          </div>
          <span className="sample-label">Sample data</span>
        </div>
        <section className="overview-nav" aria-label="Sample dashboard pages">
          <span aria-current="page">Overview</span>
          <span>Realtime</span>
          <span>Sources</span>
          <span>Events</span>
          <span>Settings</span>
        </section>
        <div className="overview-content">
          <div className="overview-controls">
            <span>example.com</span>
            <span>
              Last 7 days <ChevronIcon />
            </span>
          </div>
          <div className="overview-stats">
            <PreviewStat label="Visitors" value="1,284" detail="Unique visitors" />
            <PreviewStat label="Pageviews" value="2,910" detail="Across 7 days" />
            <PreviewStat label="Custom events" value="632" detail="Events received" />
          </div>
          <div className="overview-lower">
            <div className="preview-panel pageviews-panel">
              <div className="preview-panel-heading">
                <strong>Pageviews over time</strong>
                <span>Each day</span>
              </div>
              <svg
                className="preview-chart"
                viewBox="0 0 430 118"
                role="img"
                aria-labelledby="chart-title chart-description"
              >
                <title id="chart-title">Sample pageviews over seven days</title>
                <desc id="chart-description">
                  An illustrative line chart showing pageviews moving up and down across the week.
                </desc>
                <path d="M0 94H430M0 58H430M0 22H430" className="chart-gridline" />
                <path
                  d="M8 82C33 78 34 60 61 66S97 82 119 61 155 52 176 58 210 71 235 45 269 50 291 40 328 56 349 34 386 41 422 20V110H8Z"
                  className="chart-area"
                />
                <path
                  d="M8 82C33 78 34 60 61 66S97 82 119 61 155 52 176 58 210 71 235 45 269 50 291 40 328 56 349 34 386 41 422 20"
                  className="chart-line"
                />
                <circle cx="422" cy="20" r="4" className="chart-point" />
              </svg>
              <div className="chart-days">
                <span>Mon</span>
                <span>Tue</span>
                <span>Wed</span>
                <span>Thu</span>
                <span>Fri</span>
                <span>Sat</span>
                <span>Sun</span>
              </div>
            </div>
            <div className="preview-panel source-panel">
              <div className="preview-panel-heading">
                <strong>Top sources</strong>
                <span>Visits</span>
              </div>
              <SourceLine label="Direct" value="428" width="82%" />
              <SourceLine label="Search" value="316" width="63%" />
              <SourceLine label="AI assistants" value="142" width="34%" />
            </div>
          </div>
        </div>
      </div>
      <figcaption id="overview-caption">
        A small preview of the Revtrail Overview. Numbers shown are sample data.
      </figcaption>
    </figure>
  );
}

function PreviewStat({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="preview-stat">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}

function SourceLine({ label, value, width }: { label: string; value: string; width: string }) {
  return (
    <div className="source-line">
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
      <span className="source-track">
        <span style={{ width }} />
      </span>
    </div>
  );
}

function PricingCard({
  name,
  price,
  events,
  sites,
  featured = false,
}: {
  name: string;
  price: string;
  events: string;
  sites: string;
  featured?: boolean;
}) {
  return (
    <article className={`pricing-card${featured ? " pricing-card-featured" : ""}`}>
      <div className="pricing-card-top">
        <h3>{name}</h3>
        {featured ? <span className="plan-note">Early access</span> : null}
      </div>
      <p className="price">
        <strong>{price}</strong>
        <span>/ month</span>
      </p>
      <p className="plan-capacity">
        {events}
        <br />
        {sites}
      </p>
      <ul>
        <li>
          <CheckIcon />
          All available features
        </li>
        <li>
          <CheckIcon />
          Monthly event allowance
        </li>
      </ul>
      <Link className={featured ? "button" : "button button-outline"} href="/signup">
        Start free
      </Link>
    </article>
  );
}

function FeatureIcon({ kind }: { kind: string }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <svg className="feature-icon" viewBox="0 0 28 28" aria-hidden="true" {...common}>
      {kind === "overview" ? (
        <>
          <rect x="4" y="4" width="8" height="8" rx="1.5" />
          <rect x="16" y="4" width="8" height="5" rx="1.5" />
          <rect x="16" y="13" width="8" height="11" rx="1.5" />
          <rect x="4" y="16" width="8" height="8" rx="1.5" />
        </>
      ) : null}
      {kind === "realtime" ? (
        <>
          <path d="M3 14h5l3-7 5 14 3-7h6" />
          <circle cx="14" cy="14" r="11" />
        </>
      ) : null}
      {kind === "sources" ? (
        <>
          <circle cx="14" cy="7" r="3" />
          <circle cx="7" cy="20" r="3" />
          <circle cx="21" cy="20" r="3" />
          <path d="m12.5 9.6-4 7.8m7-7.8 4 7.8M10 20h8" />
        </>
      ) : null}
      {kind === "events" ? (
        <>
          <path d="M6 5h16M6 14h16M6 23h16" />
          <circle cx="10" cy="5" r="2.5" fill="var(--m-bg)" />
          <circle cx="18" cy="14" r="2.5" fill="var(--m-bg)" />
          <circle cx="13" cy="23" r="2.5" fill="var(--m-bg)" />
        </>
      ) : null}
      {kind === "context" ? (
        <>
          <path d="M14 24s8-7.4 8-13a8 8 0 1 0-16 0c0 5.6 8 13 8 13Z" />
          <circle cx="14" cy="11" r="2.6" />
        </>
      ) : null}
      {kind === "install" ? (
        <>
          <path d="M14 3v14m-5-5 5 5 5-5" />
          <path d="M5 18v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4" />
        </>
      ) : null}
      {kind === "revenue" ? (
        <>
          <circle cx="14" cy="14" r="10" />
          <path d="M17 9.5c-.7-.8-1.7-1.2-3-1.2-1.8 0-3 .9-3 2.2 0 3.4 6 .9 6 4.6 0 1.4-1.3 2.4-3.2 2.4-1.5 0-2.8-.5-3.5-1.5M14 6v2.3m0 11.4V22" />
        </>
      ) : null}
      {kind === "agents" ? (
        <>
          <circle cx="14" cy="6" r="3" />
          <circle cx="7" cy="21" r="3" />
          <circle cx="21" cy="21" r="3" />
          <path d="m12.8 8.7-4.5 9.6m7-9.6 4.5 9.6M10 21h8" />
        </>
      ) : null}
    </svg>
  );
}

function TrailMiniIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M4 15.5 9.8 4l6.2 11.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="4" cy="15.5" r="2" fill="currentColor" />
      <circle cx="9.8" cy="4" r="2" fill="currentColor" />
      <circle cx="16" cy="15.5" r="2" fill="currentColor" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg className="check-icon" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path
        d="m4 9.3 3.2 3.2L14 5.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg className="arrow-icon" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path
        d="M3.5 9h10m-4-4 4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg className="chevron-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="m4 6 4 4 4-4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
