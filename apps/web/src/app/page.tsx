import "@/components/marketing/marketing.css";
import type { Metadata } from "next";
import { MarketingHome } from "@/components/marketing/home";
import { MarketingFrame } from "@/components/marketing/site-shell";

export const metadata: Metadata = {
  title: "Revtrail — See what brings paying customers",
  description:
    "See which links bring paying customers with privacy-minded analytics, revenue by source, and a 13-tool MCP server for your coding agent.",
  openGraph: {
    title: "Revtrail — See what brings paying customers",
    description:
      "Follow visits through to revenue with a ~2 KB deferred script, no analytics cookies, and answers from your coding agent.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Revtrail — See what brings paying customers",
    description:
      "Follow visits through to revenue with a ~2 KB deferred script and no analytics cookies.",
  },
};

export default function HomePage() {
  return (
    <MarketingFrame>
      <MarketingHome />
    </MarketingFrame>
  );
}
