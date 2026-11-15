import "@/components/marketing/marketing.css";
import { DocsLayout } from "@/components/marketing/docs-layout";
import { MarketingFrame } from "@/components/marketing/site-shell";

export default function DocumentationLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <MarketingFrame>
      <DocsLayout>{children}</DocsLayout>
    </MarketingFrame>
  );
}
