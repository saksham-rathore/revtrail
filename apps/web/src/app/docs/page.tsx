import type { Metadata } from "next";
import Link from "next/link";
import { DocsPage } from "@/components/marketing/docs-layout";

export const metadata: Metadata = {
  title: "Getting started",
  description: "Add your first site to Revtrail and confirm that analytics data is arriving.",
};

const toc = [
  { id: "add-a-site", title: "Add a site" },
  { id: "install-the-script", title: "Install the script" },
  { id: "confirm-data", title: "Confirm data is arriving" },
  { id: "next-steps", title: "Next steps" },
];

export default function GettingStartedPage() {
  return (
    <DocsPage
      title="Getting started"
      description="Add one script to your site, then watch Revtrail confirm that it is receiving data."
      toc={toc}
    >
      <section id="add-a-site">
        <h2>Add a site</h2>
        <p>
          Sign in to Revtrail, add a site, and open its install instructions. The dashboard shows a
          script tag with your site ID and the configured tracker URL.
        </p>
      </section>
      <section id="install-the-script">
        <h2>Install the script</h2>
        <p>
          Copy the script into your site’s root document head. It loads with <code>defer</code>, so
          it does not block page rendering. The same setup screen has a{" "}
          <strong>Copy prompt for your AI agent</strong> action; paste that prompt into Claude Code
          or Cursor to add the tag in the right file for your project.
        </p>
        <p>
          See the <Link href="/docs/install">framework install examples</Link> for HTML, Next.js,
          React/Vite, Astro, Vue/Nuxt, and WordPress.
        </p>
      </section>
      <section id="confirm-data">
        <h2>Confirm data is arriving</h2>
        <p>
          Open the site you just installed. The setup status changes to{" "}
          <strong>Receiving data</strong> after the tracker sends its first event.
        </p>
        <p>
          You can also open the <Link href="/demo">live demo</Link> to see Revtrail without signing
          up.
        </p>
      </section>
      <section id="next-steps">
        <h2>Next steps</h2>
        <ul>
          <li>
            <Link href="/docs/custom-events">Track custom events</Link> for actions in your product.
          </li>
          <li>
            <Link href="/docs/revenue">Attribute payments to visitors</Link> with Dodo or the server
            API.
          </li>
          <li>
            <Link href="/docs/utm-campaigns">Review UTM and campaign behavior</Link>.
          </li>
          <li>
            <Link href="/docs/privacy">See what the tracker sends</Link>.
          </li>
        </ul>
      </section>
    </DocsPage>
  );
}
