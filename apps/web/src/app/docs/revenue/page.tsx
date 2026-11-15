import type { Metadata } from "next";
import { CodeBlock, DocsPage } from "@/components/marketing/docs-layout";

export const metadata: Metadata = {
  title: "Revenue attribution",
  description: "Attribute Dodo Payments and server-reported revenue to Revtrail visitors.",
};

const toc = [
  { id: "dodo", title: "Dodo Payments" },
  { id: "server-api", title: "Server API" },
  { id: "attribution", title: "Attribution" },
];

export default function RevenueDocsPage() {
  return (
    <DocsPage
      title="Revenue attribution"
      description="Connect verified Dodo Payments webhooks or report payments from a trusted server to see revenue by source and landing page."
      toc={toc}
    >
      <section id="dodo">
        <h2>Dodo Payments</h2>
        <ol>
          <li>Open a site's Settings and enter its Dodo webhook signing secret in Payments.</li>
          <li>
            Add the displayed Dodo endpoint, <code>/api/webhooks/dodo/{"{siteId}"}</code>, in Dodo
            Payments.
          </li>
          <li>
            Subscribe to <code>payment.succeeded</code> and <code>refund.succeeded</code>.
          </li>
          <li>
            Pass the visitor ID from <code>trail.visitorId()</code> through your checkout request.
          </li>
        </ol>
        <p>
          Include that ID as <code>metadata.revtrail_vid</code> when creating the Dodo checkout. The
          webhook handler verifies the signature before recording revenue and links a matching
          visitor to their latest session. The <code>withRevtrail</code> helper in{" "}
          <code>revtrail/dodo</code> adds the ID to Dodo metadata while preserving the other
          checkout parameters.
        </p>
        <CodeBlock
          language="TypeScript"
          code={`import { withRevtrail } from "revtrail/dodo";

const checkout = await dodo.checkoutSessions.create(
  withRevtrail({ product_cart: [{ product_id: "pdt_…", quantity: 1 }] }, visitorId),
);`}
        />
      </section>

      <section id="server-api">
        <h2>Server API</h2>
        <p>
          Use a write-scoped API key to report revenue from a trusted payment webhook. Amounts are
          integers in the currency's minor unit; payment IDs make retries idempotent.
        </p>
        <CodeBlock
          language="HTTP · POST /api/v1/revenue"
          code={`Authorization: Bearer rt_live_YOUR_WRITE_KEY
Content-Type: application/json

{
  "siteId": "site_…",
  "visitorId": "visitor_…",
  "amount": 1299,
  "currency": "USD",
  "paymentId": "pay_…"
}`}
        />
        <p>
          The <code>revtrail/server</code> entry point provides{" "}
          <code>createRevtrail().revenue(...)</code> for this API. Server-side custom events use{" "}
          <code>POST /api/v1/events</code> or <code>track</code> and <code>trackBatch</code> from
          the same entry point; see <a href="/docs/custom-events">Custom events</a> for event fields
          and limits.
        </p>
      </section>

      <section id="attribution">
        <h2>Attribution</h2>
        <p>
          Revenue reports show net amounts by currency, visitor, source, and session entry page. The
          dashboard offers first-touch and payment-session attribution. Refunds are stored as
          negative revenue events. Revtrail does not convert currencies.
        </p>
        <p>
          The <a href="/docs/mcp">MCP server</a> also exposes <code>get_revenue</code> to scoped API
          keys.
        </p>
      </section>
    </DocsPage>
  );
}
