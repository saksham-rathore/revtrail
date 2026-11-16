import Link from "next/link";
import type { ReactNode } from "react";
import { CopyButton } from "@/components/marketing/copy-button";
import { DocsPager, DocsSidebarNav, DocsToc } from "@/components/marketing/docs-nav";

export function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="docs-shell">
      <aside className="docs-sidebar">
        <DocsSidebarNav />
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
        <DocsPager />
      </main>
      <aside className="docs-toc">
        <h2>On this page</h2>
        <DocsToc items={toc} />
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
