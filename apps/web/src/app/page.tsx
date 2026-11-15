import "@/components/marketing/marketing.css";
import { MarketingHome } from "@/components/marketing/home";
import { MarketingFrame } from "@/components/marketing/site-shell";

export default function HomePage() {
  return (
    <MarketingFrame>
      <MarketingHome />
    </MarketingFrame>
  );
}
