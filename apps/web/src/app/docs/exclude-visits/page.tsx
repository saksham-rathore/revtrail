import type { Metadata } from "next";
import { CodeBlock, DocsPage } from "@/components/marketing/docs-layout";

export const metadata: Metadata = {
  title: "Exclude your own visits",
  description: "Set trail_ignore in localStorage before the tracker loads to exclude your browser.",
};

const toc = [
  { id: "opt-out-this-browser", title: "Opt out this browser" },
  { id: "turn-tracking-back-on", title: "Turn tracking back on" },
];

export default function ExcludeVisitsPage() {
  return (
    <DocsPage
      title="Exclude your own visits"
      description="Set one localStorage value in your browser to keep the Revtrail tracker from sending analytics events there."
      toc={toc}
    >
      <section id="opt-out-this-browser">
        <h2>Opt out this browser</h2>
        <p>
          In the browser console, set <code>trail_ignore</code> to <code>"1"</code>. Do this before
          the page loads the tracker. The setting applies to that browser’s localStorage.
        </p>
        <CodeBlock
          language="JavaScript · browser console"
          code={`localStorage.setItem("trail_ignore", "1");`}
        />
      </section>
      <section id="turn-tracking-back-on">
        <h2>Turn tracking back on</h2>
        <p>
          Remove the value and reload the site to allow the tracker to run again in that browser.
        </p>
        <CodeBlock
          language="JavaScript · browser console"
          code={`localStorage.removeItem("trail_ignore");`}
        />
      </section>
    </DocsPage>
  );
}
