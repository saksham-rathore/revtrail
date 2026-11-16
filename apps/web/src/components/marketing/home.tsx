import Link from "next/link";
import { AnimatedNumber } from "@/components/marketing/animated-number";
import { DashboardPerspective } from "@/components/marketing/dashboard-perspective";
import { FAQAccordion } from "@/components/marketing/faq-accordion";
import { InstallTabs } from "@/components/marketing/install-tabs";
import { Reveal } from "@/components/marketing/reveal";
import { formatSampleCurrency, marketingSampleData } from "@/components/marketing/sample-data";
import {
  AgentChatVisual,
  IntegrationsOrbitVisual,
  LiveEventsVisual,
  ProxyShieldVisual,
  RealtimeMapVisual,
  RevenueBarsVisual,
  TrackingBeamVisual,
} from "@/components/marketing/visuals";
import { getPlanCatalog } from "@/lib/plans";

const integrations = [
  "Next.js",
  "React",
  "Vue",
  "Astro",
  "Svelte",
  "WordPress",
  "Dodo Payments",
  "Claude Code",
  "Cursor",
  "Codex",
];

const faqs = [
  {
    question: "What does Revtrail collect?",
    answer:
      "Revtrail records pageviews, custom events, engagement, and payment events you send from Dodo or your server. It keeps campaign values and useful device or location context while leaving full query strings, URL hashes, and form contents out of analytics records.",
  },
  {
    question: "Does Revtrail use cookies or store IP addresses?",
    answer:
      "The tracker sends no cookies. Anonymous visitor and session IDs use localStorage when it is available, with an in-memory fallback. The collector uses a request IP for rate limiting, then discards it; IP addresses are not stored in analytics records.",
  },
  {
    question: "How do I see revenue by source?",
    answer:
      "Connect a verified Dodo Payments webhook, or send payment events from a trusted server through the revenue API. Include the visitor ID with checkout metadata to connect a payment to its visit and source.",
  },
  {
    question: "Can my coding agent set up Revtrail?",
    answer:
      "Yes. Claude Code, Cursor, and other compatible MCP clients can use Revtrail’s 13 tools to get install instructions, verify incoming events, and read aggregated analytics. API keys are read-only by default.",
  },
  {
    question: "Which frameworks can I use it with?",
    answer:
      "The deferred script tag works anywhere that can load a script. Revtrail also has package entry points and installation examples for Next.js, React, Astro, Vue, Nuxt, SvelteKit, WordPress, and plain HTML.",
  },
  {
    question: "What is included on the free plan?",
    answer:
      "The Free plan includes up to 10,000 events per month for one site. Starter and Growth raise the event and site limits; all current product features are included on every plan.",
  },
] as const;

const planCatalog = getPlanCatalog();

export function MarketingHome() {
  return (
    <main className="mk-main">
      <section className="mk-hero" id="product" aria-labelledby="hero-title">
        <div className="mk-hero-glow" aria-hidden="true" />
        <div className="mk-hero-rings" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="mk-wrap mk-hero-inner">
          <Reveal className="mk-hero-copy">
            <Link className="mk-announcement" href="/docs/mcp">
              <span className="mk-announcement-dot" aria-hidden="true" />
              New: MCP server for Claude &amp; Cursor <ArrowIcon />
            </Link>
            <h1 id="hero-title">
              See which links bring <span>paying customers</span>
            </h1>
            <p className="mk-hero-summary">
              Follow visits through to revenue with a ~2 KB deferred script. See revenue by source
              without analytics cookies, then ask your coding agent what to do next.
            </p>
            <div className="mk-actions">
              <Link className="mk-button mk-button-primary" href="/signup">
                Start free <ArrowIcon />
              </Link>
              <Link className="mk-button mk-button-secondary" href="/demo">
                View live demo
              </Link>
            </div>
            <ul className="mk-hero-trust" aria-label="Revtrail at a glance">
              <li>
                <CheckIcon /> Free up to 10K events/mo
              </li>
              <li>
                <CheckIcon /> No analytics cookies
              </li>
              <li>
                <CheckIcon /> ~2 KB gzipped script
              </li>
            </ul>
          </Reveal>
        </div>
      </section>

      <DashboardPerspective />

      <section className="mk-marquee" aria-label="Works with these tools and frameworks">
        <div className="mk-wrap mk-marquee-inner">
          <span className="mk-marquee-label">Works with</span>
          <div className="mk-marquee-window">
            <div className="mk-marquee-track">
              {[0, 1].map((copy) => (
                <ul className="mk-marquee-list" key={copy} aria-hidden={copy === 1}>
                  {integrations.map((integration) => (
                    <li key={integration}>{integration}</li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mk-section mk-wrap" id="features" aria-labelledby="bento-title">
        <Reveal className="mk-section-heading">
          <h2 id="bento-title">Everything you need to see what’s working</h2>
          <p>Follow the path from first visit to the payment that matters.</p>
        </Reveal>
        <div className="mk-bento-grid">
          <article className="mk-bento-card mk-bento-map">
            <div className="mk-bento-visual mk-bento-visual-map">
              <RealtimeMapVisual />
            </div>
            <div className="mk-bento-copy">
              <h3>Know who’s here, as it happens</h3>
              <p>See live visitors and the pages they’re exploring.</p>
            </div>
          </article>
          <article className="mk-bento-card mk-bento-revenue">
            <div className="mk-bento-visual">
              <RevenueBarsVisual />
            </div>
            <div className="mk-bento-copy">
              <h3>Revenue by source</h3>
              <p>Connect a payment to the link and page that earned it.</p>
            </div>
          </article>
          <article className="mk-bento-card mk-bento-agent">
            <div className="mk-bento-visual">
              <AgentChatVisual />
            </div>
            <div className="mk-bento-copy">
              <h3>Ask your agent</h3>
              <p>Get a useful answer from your analytics, right in your workflow.</p>
            </div>
          </article>
          <article className="mk-bento-card mk-bento-integrations">
            <div className="mk-bento-visual">
              <IntegrationsOrbitVisual />
            </div>
            <div className="mk-bento-copy">
              <h3>Fits your stack</h3>
              <p>Start with a script tag, framework package, or your coding agent.</p>
            </div>
          </article>
          <article className="mk-bento-card mk-bento-events">
            <div className="mk-bento-visual">
              <LiveEventsVisual />
            </div>
            <div className="mk-bento-copy">
              <h3>See the first event land</h3>
              <p>Live events make it easy to confirm your setup is working.</p>
            </div>
          </article>
        </div>
      </section>

      <section className="mk-section mk-how mk-wrap" id="how-it-works" aria-labelledby="how-title">
        <Reveal className="mk-section-heading">
          <h2 id="how-title">From first visit to first answer</h2>
          <p>Start tracking in minutes. Connect payments whenever you’re ready.</p>
        </Reveal>
        <div className="mk-steps-line" aria-hidden="true">
          <span />
        </div>
        <div className="mk-steps-grid">
          <Reveal className="mk-step-card" delay={0}>
            <span className="mk-step-index">01</span>
            <h3>Add the tag</h3>
            <p>Paste one deferred script, or ask your agent to install it.</p>
            <div className="mk-step-code">
              <InstallTabs />
            </div>
          </Reveal>
          <Reveal className="mk-step-card" delay={0.06}>
            <span className="mk-step-index">02</span>
            <h3>Watch an event arrive</h3>
            <p>Confirm the first pageview in your dashboard or with verify_install.</p>
            <div className="mk-step-visual mk-step-events">
              <LiveEventsVisual />
            </div>
          </Reveal>
          <Reveal className="mk-step-card" delay={0.12}>
            <span className="mk-step-index">03</span>
            <h3>Connect payments</h3>
            <p>Link verified Dodo payments and see which sources bring customers.</p>
            <RevenueMiniCard />
          </Reveal>
        </div>
      </section>

      <section className="mk-section mk-feature-split mk-wrap" aria-labelledby="agent-title">
        <Reveal className="mk-feature-copy">
          <h2 id="agent-title">Built for your AI agent</h2>
          <p className="mk-feature-lead">
            Your coding agent can set up tracking, confirm data is arriving, and answer the next
            question from the same place you work.
          </p>
          <ul className="mk-feature-points">
            <li>
              <CheckIcon />
              <span>
                <strong>13 MCP tools</strong> for setup and aggregated analytics
              </span>
            </li>
            <li>
              <CheckIcon />
              <span>
                <strong>verify_install</strong> waits for a pageview and gives troubleshooting steps
              </span>
            </li>
            <li>
              <CheckIcon />
              <span>
                <strong>Read-only by default</strong> with site-scoped API keys
              </span>
            </li>
            <li>
              <CheckIcon />
              <span>
                <strong>Ready to read</strong> with a product guide at <code>/llms.txt</code>
              </span>
            </li>
          </ul>
          <Link className="mk-text-link" href="/docs/mcp">
            Explore the MCP server <ArrowIcon />
          </Link>
          <div className="mk-tool-terminal">
            <div className="mk-terminal-head">
              <span>
                <i />
                <i />
                <i />
              </span>
              <b>revtrail · mcp</b>
              <span>read-only</span>
            </div>
            <div className="mk-terminal-line">
              <span>›</span> get_revenue(<b>range</b>=<em>"7d"</em>)
            </div>
            <div className="mk-terminal-line">
              <span>›</span> get_sources(<b>range</b>=<em>"7d"</em>)
            </div>
            <div className="mk-terminal-line">
              <span>›</span> verify_install(<b>site_id</b>=<em>"site_…"</em>)
            </div>
            <div className="mk-terminal-foot">
              <CheckIcon /> Site scope checked · summary data only
            </div>
          </div>
        </Reveal>
        <Reveal className="mk-feature-visual" delay={0.08}>
          <TrackingBeamVisual />
        </Reveal>
      </section>

      <section
        className="mk-section mk-feature-split mk-feature-private mk-wrap"
        aria-labelledby="private-title"
      >
        <Reveal className="mk-feature-visual">
          <ProxyShieldVisual />
        </Reveal>
        <Reveal className="mk-feature-copy" delay={0.08}>
          <h2 id="private-title">Private by default, more resilient by design</h2>
          <p className="mk-feature-lead">
            Keep the signal that helps you understand your site, without sending a full trail of
            personal data.
          </p>
          <ul className="mk-feature-points">
            <li>
              <CheckIcon />
              <span>
                <strong>No analytics cookies</strong> — IDs use localStorage when available
              </span>
            </li>
            <li>
              <CheckIcon />
              <span>
                <strong>No stored IP addresses</strong> in analytics records
              </span>
            </li>
            <li>
              <CheckIcon />
              <span>
                <strong>Campaign values only</strong> — full query strings and hashes are dropped
              </span>
            </li>
            <li>
              <CheckIcon />
              <span>
                <strong>First-party proxy</strong> at <code>/_rt</code> helps requests avoid
                third-party blocklists
              </span>
            </li>
            <li>
              <CheckIcon />
              <span>
                <strong>~2 KB and deferred</strong> so the page can keep loading
              </span>
            </li>
          </ul>
          <Link className="mk-text-link" href="/docs/privacy">
            Read the privacy details <ArrowIcon />
          </Link>
        </Reveal>
      </section>

      <section className="mk-stats-band" aria-label="Revtrail facts">
        <div className="mk-wrap mk-stats-grid">
          <Stat value={2} prefix="~" suffix=" KB" label="gzipped browser script" />
          <Stat value={0} label="analytics cookies" />
          <Stat value={0} label="IP addresses stored in analytics" />
          <Stat value={13} label="MCP tools" />
        </div>
      </section>

      <section
        className="mk-section mk-wrap mk-pricing"
        id="pricing"
        aria-labelledby="pricing-title"
      >
        <Reveal className="mk-section-heading">
          <h2 id="pricing-title">Simple plans that scale with your traffic</h2>
          <p>All current features on every plan. Choose a monthly limit that fits.</p>
        </Reveal>
        <div className="mk-plan-grid">
          {planCatalog.map((plan) => (
            <article
              className={`mk-plan-card${plan.id === "starter" ? " mk-plan-featured" : ""}`}
              key={plan.id}
            >
              {plan.id === "starter" ? <span className="mk-plan-badge">Most popular</span> : null}
              <h3>{plan.name}</h3>
              <p className="mk-plan-description">
                {plan.id === "free"
                  ? "For getting started"
                  : plan.id === "starter"
                    ? "For growing sites"
                    : "For busy products"}
              </p>
              <p className="mk-plan-price">
                <strong>${plan.monthlyPriceUsd}</strong>
                <span>/ month</span>
              </p>
              <ul className="mk-plan-limits">
                <li>
                  <CheckIcon /> {formatNumber(plan.eventsPerMonth)} events per month
                </li>
                <li>
                  <CheckIcon /> {plan.siteLimit} {plan.siteLimit === 1 ? "site" : "sites"}
                </li>
                <li>
                  <CheckIcon /> All current features
                </li>
              </ul>
              <Link
                className={
                  plan.id === "starter"
                    ? "mk-button mk-button-primary"
                    : "mk-button mk-button-secondary"
                }
                href="/signup"
              >
                Start with {plan.name}
              </Link>
            </article>
          ))}
        </div>
        <p className="mk-pricing-note">Monthly billing · event and site limits scale by plan</p>
      </section>

      <section className="mk-section mk-wrap mk-faq" aria-labelledby="faq-title">
        <Reveal className="mk-faq-heading">
          <div>
            <h2 id="faq-title">Questions, answered</h2>
            <p>Clear details about tracking, revenue, and getting started.</p>
          </div>
          <Link className="mk-text-link" href="/docs/faq">
            Visit the help docs <ArrowIcon />
          </Link>
        </Reveal>
        <FAQAccordion items={faqs} />
      </section>

      <section className="mk-wrap mk-final-cta" aria-labelledby="final-title">
        <div className="mk-final-pattern" aria-hidden="true" />
        <Reveal className="mk-final-content">
          <h2 id="final-title">Start tracking in 2 minutes</h2>
          <p>Free up to 10K events a month. Add one tag and see what happens next.</p>
          <div className="mk-actions">
            <Link className="mk-button mk-button-light" href="/signup">
              Start free <ArrowIcon />
            </Link>
            <Link className="mk-button mk-button-dark-outline" href="/demo">
              Explore the live demo
            </Link>
          </div>
        </Reveal>
      </section>
    </main>
  );
}

function Stat({
  value,
  prefix,
  suffix,
  label,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  label: string;
}) {
  return (
    <Reveal className="mk-stat">
      <strong>
        <AnimatedNumber
          value={value}
          {...(prefix ? { prefix } : {})}
          {...(suffix ? { suffix } : {})}
        />
      </strong>
      <span>{label}</span>
    </Reveal>
  );
}

function RevenueMiniCard() {
  const sources = marketingSampleData.revenueBySource.slice(0, 4);
  const leadingSource = sources[0];
  if (!leadingSource) return null;
  const maximumRevenue = Math.max(...sources.map((source) => source.sevenDayRevenue));
  return (
    <div className="mk-revenue-mini">
      <div className="mk-mini-head">
        <span>Revenue by source</span>
        <b>{marketingSampleData.periods.revenue}</b>
      </div>
      <div className="mk-mini-total">
        <strong>{formatSampleCurrency(leadingSource.sevenDayRevenue)}</strong>
        <span>{leadingSource.sevenDayCustomers} customers</span>
      </div>
      <div className="mk-mini-bars" aria-hidden="true">
        {sources.map((source, index) => (
          <i
            key={source.name}
            style={{
              height: `${(source.sevenDayRevenue / maximumRevenue) * 68}%`,
              opacity: 1 - index * 0.14,
            }}
          />
        ))}
      </div>
      <div className="mk-mini-labels">
        {sources.map((source) => (
          <span key={source.name}>{source.name}</span>
        ))}
      </div>
    </div>
  );
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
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

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="m3.4 8.2 2.7 2.7 6.5-6.1"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
