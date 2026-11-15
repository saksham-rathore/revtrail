import type { Metadata } from "next";
import { CodeBlock, DocsPage } from "@/components/marketing/docs-layout";

export const metadata: Metadata = {
  title: "Identify users",
  description: "Associate a visitor with a user ID from your product using trail.identify.",
};

const toc = [
  { id: "identify-a-user", title: "Identify a user" },
  { id: "visitor-id", title: "Read the visitor ID" },
];

export default function IdentifyPage() {
  return (
    <DocsPage
      title="Identify users"
      description="When a visitor signs in, you can associate their analytics visitor with an ID from your product."
      toc={toc}
    >
      <section id="identify-a-user">
        <h2>Identify a user</h2>
        <p>
          Call <code>trail.identify(userId)</code> once you know the user ID. The value is trimmed
          and limited to 128 characters.
        </p>
        <CodeBlock
          language="JavaScript"
          code={`// After your app confirms the signed-in user\ntrail.identify("user_123");`}
        />
        <p>
          The identifier is associated with the current visitor in Revtrail. Choose the ID your
          product uses for that user.
        </p>
      </section>
      <section id="visitor-id">
        <h2>Read the visitor ID</h2>
        <p>
          <code>trail.visitorId()</code> returns the anonymous visitor ID used by the current
          browser. The tracker keeps it in localStorage when available.
        </p>
        <CodeBlock language="JavaScript" code={`const visitorId = trail.visitorId();`} />
      </section>
    </DocsPage>
  );
}
