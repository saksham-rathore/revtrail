import "@/components/marketing/marketing.css";
import { MarketingFrame } from "@/components/marketing/site-shell";

export default function MarketingLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <MarketingFrame>{children}</MarketingFrame>;
}
