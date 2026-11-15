import type { Metadata } from "next";
import { CodeBlock, DocsPage } from "@/components/marketing/docs-layout";

export const metadata: Metadata = {
  title: "UTM & campaigns",
  description:
    "See how Revtrail captures UTM values and supported ad click IDs for campaign attribution.",
};

const toc = [
  { id: "utm-fields", title: "UTM fields" },
  { id: "paid-click-ids", title: "Paid click IDs" },
  { id: "campaign-sessions", title: "Campaign sessions" },
];

export default function CampaignsPage() {
  return (
    <DocsPage
      title="UTM & campaigns"
      description="Revtrail reads campaign values from pageviews while leaving other query parameters out of analytics records."
      toc={toc}
    >
      <section id="utm-fields">
        <h2>UTM fields</h2>
        <p>
          These URL parameters are captured when present: <code>utm_source</code>,{" "}
          <code>utm_medium</code>, <code>utm_campaign</code>, <code>utm_term</code>, and{" "}
          <code>utm_content</code>. Each value is trimmed and limited to 200 characters.
        </p>
        <CodeBlock
          language="URL example"
          code={`https://example.com/pricing?utm_source=newsletter&utm_medium=email&utm_campaign=november`}
        />
        <p>
          The page path is stored without the query string. The listed UTM values are saved
          separately for attribution.
        </p>
      </section>
      <section id="paid-click-ids">
        <h2>Paid click IDs</h2>
        <p>
          Revtrail recognizes <code>gclid</code>, <code>fbclid</code>, <code>msclkid</code>,{" "}
          <code>ttclid</code>, and <code>li_fat_id</code>. It sends the click ID type, not its
          value. A click ID can provide paid source and medium when no UTM values are present.
        </p>
      </section>
      <section id="campaign-sessions">
        <h2>Campaign sessions</h2>
        <p>
          A changed campaign attribution starts a new session. This includes a change to the UTM
          values or detected click ID. A pageview without campaign parameters does not clear the
          existing attribution. Sessions also renew after 30 minutes without activity.
        </p>
      </section>
    </DocsPage>
  );
}
