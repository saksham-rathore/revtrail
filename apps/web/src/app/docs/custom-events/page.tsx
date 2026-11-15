import type { Metadata } from "next";
import { CodeBlock, DocsPage } from "@/components/marketing/docs-layout";

export const metadata: Metadata = {
  title: "Custom events",
  description: "Record product actions with trail.track and optional scalar properties.",
};

const toc = [
  { id: "track-an-event", title: "Track an event" },
  { id: "from-your-server", title: "From your server" },
  { id: "event-names", title: "Event names" },
  { id: "event-properties", title: "Event properties" },
];

export default function CustomEventsPage() {
  return (
    <DocsPage
      title="Custom events"
      description="Send the product actions you care about with trail.track(name, props). The tracker sends the event with the current page and visitor context."
      toc={toc}
    >
      <section id="track-an-event">
        <h2>Track an event</h2>
        <p>
          Call <code>trail.track</code> after the action succeeds. Properties are optional.
        </p>
        <CodeBlock
          language="JavaScript"
          code={`trail.track("signup");\n\ntrail.track("plan selected", {\n  plan: "starter",\n  seats: 3,\n  annual: false,\n});`}
        />
      </section>
      <section id="from-your-server">
        <h2>From your server</h2>
        <p>
          Use a write API key and the <code>revtrail/server</code> package to record events after a
          trusted server action succeeds. Pass a <code>visitorId</code> from the browser or a
          <code>userId</code> previously sent with <code>trail.identify</code>. A user ID resolves
          to that site's most recently seen visitor.
        </p>
        <CodeBlock
          language="TypeScript"
          code={`import { createRevtrail } from "revtrail/server";

const revtrail = createRevtrail({ apiKey: process.env.REVTRAIL_API_KEY! });
await revtrail.track({ siteId: "site_…", userId: "user_123", name: "invoice_paid", props: { total: 1299 } });
await revtrail.trackBatch([{ siteId: "site_…", visitorId: "visitor_123", name: "report_created" }]);`}
        />
        <p>
          A single request accepts one event or a batch of up to 100. Event names and properties
          follow the limits above. <code>occurredAt</code> may be at most 7 days in the past or 5
          minutes in the future. Server events use the linked session's entry path and the site's
          configured hostname. If no visitor session resolves, the event is stored with visitor and
          session IDs set to <code>unattributed</code> and the required path set to <code>/</code>.
        </p>
        <p>
          Supply a UUID <code>eventId</code> when retrying your own requests. The server SDK creates
          one automatically and reuses it for its retry. Repeated IDs are stored once.
        </p>
      </section>
      <section id="event-names">
        <h2>Event names</h2>
        <p>
          Names are trimmed and limited to 64 characters. Allowed characters match{" "}
          <code>/^[\w .:-]+$/</code>: letters, numbers, underscore, spaces, period, colon, and
          hyphen. Empty names or names with other characters are ignored.
        </p>
      </section>
      <section id="event-properties">
        <h2>Event properties</h2>
        <p>
          Properties are optional key/value pairs. The tracker accepts up to 20 keys; each key can
          be up to 64 characters. Values can be strings (trimmed and limited to 200 characters),
          finite numbers, or booleans. Nested objects, arrays, and other value types are ignored.
        </p>
        <div className="docs-callout">
          <p>
            Send only properties that help you understand the event. Property names and values are
            part of the event payload.
          </p>
        </div>
      </section>
    </DocsPage>
  );
}
