"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type DocsLink = readonly [label: string, href: string];
type DocsGroup = { title: string; links: readonly DocsLink[] };

export const docsGroups: readonly DocsGroup[] = [
  {
    title: "Start here",
    links: [
      ["Getting started", "/docs"],
      ["Install", "/docs/install"],
      ["Testing on localhost", "/docs/localhost"],
    ],
  },
  {
    title: "Track",
    links: [
      ["Custom events", "/docs/custom-events"],
      ["Revenue attribution", "/docs/revenue"],
      ["Identify users", "/docs/identify"],
      ["Single-page apps", "/docs/single-page-apps"],
      ["UTM & campaigns", "/docs/utm-campaigns"],
      ["Exclude your visits", "/docs/exclude-visits"],
    ],
  },
  {
    title: "Reference",
    links: [
      ["Proxy through your domain", "/docs/proxying"],
      ["Privacy & data", "/docs/privacy"],
      ["MCP server", "/docs/mcp"],
      ["FAQ", "/docs/faq"],
    ],
  },
];

const flatLinks: DocsLink[] = docsGroups.flatMap((group) => [...group.links]);

function normalize(pathname: string) {
  return pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
}

export function DocsSidebarNav() {
  const pathname = normalize(usePathname() ?? "/docs");
  return (
    <nav className="docs-nav" aria-label="Documentation pages">
      {docsGroups.map((group) => (
        <div className="docs-nav-group" key={group.title}>
          <h3>{group.title}</h3>
          <ul className="docs-nav-list">
            {group.links.map(([label, href]) => (
              <li key={href}>
                <Link href={href} aria-current={pathname === href ? "page" : undefined}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function DocsToc({ items }: { items: { id: string; title: string }[] }) {
  const [active, setActive] = useState(items[0]?.id ?? "");

  useEffect(() => {
    const elements = items
      .map((item) => document.getElementById(item.id))
      .filter((element): element is HTMLElement => element !== null);
    if (elements.length === 0) return;
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        const first = elements.find((element) => visible.has(element.id));
        if (first) setActive(first.id);
      },
      { rootMargin: "-90px 0px -55% 0px" },
    );
    for (const element of elements) observer.observe(element);
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav aria-label="On this page">
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              aria-current={active === item.id ? "location" : undefined}
              onClick={() => setActive(item.id)}
            >
              {item.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function DocsPager() {
  const pathname = normalize(usePathname() ?? "/docs");
  const index = flatLinks.findIndex(([, href]) => href === pathname);
  if (index === -1) return null;
  const previous = flatLinks[index - 1];
  const next = flatLinks[index + 1];
  if (!previous && !next) return null;
  return (
    <nav className="docs-pager" aria-label="Previous and next pages">
      {previous ? (
        <Link href={previous[1]} className="docs-pager-prev">
          <span>Previous</span>
          {previous[0]}
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link href={next[1]} className="docs-pager-next">
          <span>Next</span>
          {next[0]}
        </Link>
      ) : null}
    </nav>
  );
}
