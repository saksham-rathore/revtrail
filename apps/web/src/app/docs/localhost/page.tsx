import type { Metadata } from "next";
import { CodeBlock, DocsPage } from "@/components/marketing/docs-layout";

export const metadata: Metadata = {
  title: "Testing on localhost",
  description: "Add data-allow-localhost to the Revtrail script while testing locally.",
};

const toc = [
  { id: "allow-localhost", title: "Allow localhost" },
  { id: "remove-the-attribute", title: "Before production" },
];

export default function LocalhostPage() {
  return (
    <DocsPage
      title="Testing on localhost"
      description="By default, the browser tracker skips localhost. Add one script attribute to let local testing send events."
      toc={toc}
    >
      <section id="allow-localhost">
        <h2>Allow localhost</h2>
        <p>
          Add <code>data-allow-localhost</code> to the script tag while testing on localhost,
          127.0.0.1, or a <code>.localhost</code> subdomain.
        </p>
        <CodeBlock
          language="HTML"
          code={`<script defer src="https://YOUR_TRACKER_HOST/trail.js" data-site="YOUR_SITE_ID" data-allow-localhost></script>`}
        />
      </section>
      <section id="remove-the-attribute">
        <h2>Before production</h2>
        <p>
          Remove the attribute from your production tag unless you specifically want visits from a
          localhost host to be sent.
        </p>
      </section>
    </DocsPage>
  );
}
