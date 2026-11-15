import Link from "next/link";
import type { ReactNode } from "react";
import { CopyButton } from "@/components/marketing/copy-button";

const docsLinks = [
  ["Getting started", "/docs"],
  ["Install", "/docs/install"],
  ["Custom events", "/docs/custom-events"],
  ["Revenue attribution", "/docs/revenue"],
  ["Identify users", "/docs/identify"],
  ["Single-page apps", "/docs/single-page-apps"],
  ["UTM & campaigns", "/docs/utm-campaigns"],
  ["Exclude your visits", "/docs/exclude-visits"],
  ["Testing on localhost", "/docs/localhost"],
  ["Proxy through your domain", "/docs/proxying"],
  ["Privacy & data", "/docs/privacy"],
  ["MCP server", "/docs/mcp"],
  ["FAQ", "/docs/faq"],
] as const;

export function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="docs-shell">
      <aside className="docs-sidebar">
        <h2>Documentation</h2>
        <nav aria-label="Documentation pages">
          <ul className="docs-nav-list">
            {docsLinks.map(([label, href]) => (
              <li key={href}>
                <Link href={href}>{label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      {children}
    </div>
  );
}

export type TocItem = { id: string; title: string };

export function DocsPage({
  title,
  description,
  toc,
  children,
}: {
  title: string;
  description: string;
  toc: TocItem[];
  children: ReactNode;
}) {
  return (
    <div className="docs-main">
      <main className="docs-article">
        <p className="docs-breadcrumb">
          <Link href="/docs">Docs</Link> / {title}
        </p>
        <h1>{title}</h1>
        <p className="docs-lead">{description}</p>
        {children}
      </main>
      <aside className="docs-toc">
        <h2>On this page</h2>
        <nav aria-label="On this page">
          <ul>
            {toc.map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`}>{item.title}</a>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
    </div>
  );
}

export function CodeBlock({ code, language }: { code: string; language: string }) {
  return (
    <div className="docs-code-block">
      <div className="docs-code-header">
        <span>{language}</span>
        <CopyButton value={code} label="Copy code" />
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}
