import type { Metadata } from "next";
import { DocsPage } from "@/components/marketing/docs-layout";

export const metadata: Metadata = {
  title: "Privacy & data",
  description: "See what Revtrail collects, what it drops, and how browser identifiers work.",
};

const toc = [
  { id: "browser-data", title: "Browser data" },
  { id: "what-is-dropped", title: "What is dropped" },
  { id: "server-enrichment", title: "Server enrichment" },
  { id: "identifiers-and-retention", title: "Identifiers" },
];

export default function PrivacyDataPage() {
  return (
    <DocsPage
      title="Privacy & data"
      description="The tracker sends a limited set of analytics fields. It does not send cookies or persist IP addresses in analytics records."
      toc={toc}
    >
      <section id="browser-data">
        <h2>Browser data</h2>
        <p>
          Pageview payloads include the site, hostname, pathname, page title, anonymous visitor ID,
          session ID, screen width, and browser language when available. An external referrer is
          sent as its origin and pathname. UTM fields and a supported ad click ID type are included
          when present.
        </p>
        <p>
          Custom events include the event name and accepted scalar properties. Identify events
          include the user ID you pass to <code>trail.identify</code>.
        </p>
      </section>
      <section id="what-is-dropped">
        <h2>What is dropped</h2>
        <p>
          The browser tracker does not send cookies, the full query string, URL hashes, form
          contents, or an ad click ID value. The event path is pathname only. UTM source, medium,
          campaign, term, and content values are the query-string fields retained for campaign
          attribution.
        </p>
      </section>
      <section id="server-enrichment">
        <h2>Server enrichment</h2>
        <p>
          The collector parses country, region, city, device, browser, and operating system from the
          request. It uses the request IP as a rate-limit key, then discards it; there is no IP
          column in analytics event records. The raw user agent is discarded after parsing.
        </p>
      </section>
      <section id="identifiers-and-retention">
        <h2>Identifiers</h2>
        <p>
          The anonymous visitor ID is stored in localStorage under <code>trail_vid</code>. Session
          state is stored under <code>trail_sid</code> and renews after 30 minutes without activity
          or when campaign attribution changes. If localStorage is unavailable, the tracker keeps
          identifiers in memory for the current page.
        </p>
        <p>
          Use <a href="/docs/exclude-visits">the opt-out value</a> to exclude your own browser.
          Analytics data can be removed by deleting the site.
        </p>
      </section>
    </DocsPage>
  );
}
