import type { Metadata } from "next";
import { DocsPage } from "@/components/marketing/docs-layout";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Common questions about installing and using Revtrail analytics.",
};

const toc = [
  { id: "faq-install", title: "Installation" },
  { id: "faq-tracking", title: "Tracking" },
  { id: "faq-privacy", title: "Privacy" },
  { id: "faq-plans", title: "Plans & features" },
];

const items: Array<[string, string]> = [
  [
    "Where do I put the script?",
    "Add the deferred script tag to your root document head or framework root layout. The install guide has examples for common frameworks.",
  ],
  [
    "Does the tracker block my page?",
    "No. The script tag uses defer so it loads without blocking HTML parsing.",
  ],
  [
    "How does Revtrail handle single-page apps?",
    "It observes pushState, replaceState, and popstate navigation and sends pageviews when the path key changes.",
  ],
  [
    "Can I see AI assistant traffic?",
    "Yes. Sources includes an AI assistants channel for referrers such as ChatGPT, Perplexity, and Claude.",
  ],
  [
    "Does Revtrail store IP addresses?",
    "No. The collector uses a request IP for rate limiting and discards it; IP addresses are not stored in analytics records.",
  ],
  [
    "What is included in each plan?",
    "Every plan includes current product features. Event volume and site limits depend on the selected plan. Revenue attribution through Dodo, server event APIs, and the MCP server are available.",
  ],
];

export default function DocsFaqPage() {
  return (
    <DocsPage
      title="FAQ"
      description="Answers to common questions about installing the tracker and understanding its behavior."
      toc={toc}
    >
      <section id="faq-install">
        <h2>Installation</h2>
        <div className="docs-faq">
          {items.slice(0, 2).map(([question, answer]) => (
            <FaqItem key={question} question={question} answer={answer} />
          ))}
        </div>
      </section>
      <section id="faq-tracking">
        <h2>Tracking</h2>
        <div className="docs-faq">
          {items.slice(2, 4).map(([question, answer]) => (
            <FaqItem key={question} question={question} answer={answer} />
          ))}
        </div>
      </section>
      <section id="faq-privacy">
        <h2>Privacy</h2>
        <div className="docs-faq">
          {items.slice(4, 5).map(([question, answer]) => (
            <FaqItem key={question} question={question} answer={answer} />
          ))}
        </div>
      </section>
      <section id="faq-plans">
        <h2>Plans &amp; roadmap</h2>
        <div className="docs-faq">
          {items.slice(5).map(([question, answer]) => (
            <FaqItem key={question} question={question} answer={answer} />
          ))}
        </div>
      </section>
    </DocsPage>
  );
}

function FaqItem({ question, answer }: { question: string; answer: string }) {
  return (
    <details>
      <summary>{question}</summary>
      <p>{answer}</p>
    </details>
  );
}
