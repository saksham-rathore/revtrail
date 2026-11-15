import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How Revtrail handles visitor analytics data.",
};

export default function PrivacyPage() {
  return (
    <main className="simple-marketing-page section-wrap">
      <h1>Privacy is part of the product.</h1>
      <p className="simple-page-lead">
        Revtrail is built to answer useful analytics questions while collecting less personal data.
      </p>
      <div className="simple-page-copy">
        <h2>What the tracker sends</h2>
        <p>
          The browser sends page paths without query strings or hashes, page titles, external
          referrer paths, UTM values, supported ad click ID types, an anonymous visitor ID, and
          events you choose to send. It does not send cookies, IP addresses, or full query strings.
        </p>
        <h2>How identifiers work</h2>
        <p>
          An anonymous visitor ID is kept in localStorage. You can optionally call{" "}
          <code>trail.identify(userId)</code> to associate an identifier from your product with that
          visitor.
        </p>
        <h2>More detail</h2>
        <p>
          Read the{" "}
          <Link className="text-link" href="/docs/privacy">
            Privacy &amp; data guide
          </Link>{" "}
          for the fields collected and how to exclude your own visits.
        </p>
      </div>
    </main>
  );
}
