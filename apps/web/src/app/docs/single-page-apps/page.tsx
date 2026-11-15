import type { Metadata } from "next";
import { DocsPage } from "@/components/marketing/docs-layout";

export const metadata: Metadata = {
  title: "Single-page apps",
  description:
    "Revtrail observes browser history navigation and sends pageviews for single-page app routes.",
};

const toc = [
  { id: "automatic-pageviews", title: "Automatic pageviews" },
  { id: "what-counts-as-navigation", title: "What counts as navigation" },
];

export default function SinglePageAppsPage() {
  return (
    <DocsPage
      title="Single-page apps"
      description="The tracker watches common browser history navigation so route changes in a single-page app can produce pageviews without a framework plugin."
      toc={toc}
    >
      <section id="automatic-pageviews">
        <h2>Automatic pageviews</h2>
        <p>
          Revtrail observes <code>history.pushState</code>, <code>history.replaceState</code>, and
          the browser’s <code>popstate</code> event. When the current path key changes, it sends a
          pageview and starts measuring time on the new page.
        </p>
        <p>
          Install the same script tag you use for a regular site. No extra router integration is
          required.
        </p>
      </section>
      <section id="what-counts-as-navigation">
        <h2>What counts as navigation</h2>
        <p>
          The page path sent to Revtrail is the pathname only. A change to the pathname or query
          string can trigger a new pageview, but the query string itself is not sent. A hash-only
          change does not trigger a pageview.
        </p>
      </section>
    </DocsPage>
  );
}
