"use client";

import { useState } from "react";
import { LiveInstallStatus } from "@/components/dashboard/live-install-status";
import { TRACKER_URL } from "@/lib/public-env";

type Site = { id: string; domain: string };
type InstallTab = "html" | "next" | "vite";

const tabLabels: Record<InstallTab, string> = {
  html: "HTML",
  next: "Next.js",
  vite: "React (Vite)",
};

export function InstallSetup({ site, welcome }: { site: Site; welcome: boolean }) {
  const [tab, setTab] = useState<InstallTab>("html");
  const [copied, setCopied] = useState<"script" | "prompt" | false>(false);
  const scriptTag = `<script defer src="${TRACKER_URL}/trail.js" data-site="${site.id}"></script>`;
  const codeByTab: Record<InstallTab, string> = {
    html: `<!-- Add this inside your <head> -->\n${scriptTag}`,
    next: `// Add to app/layout.tsx or pages/_document.tsx\n${scriptTag}`,
    vite: `// Add to index.html inside <head>\n${scriptTag}`,
  };
  const prompt = `You are working in my project. Detect its framework and add the Revtrail analytics script to the root document head or root layout, using the right place for this project (Next.js App Router, Next.js Pages Router, React/Vite, Astro, or plain HTML). Add this exact script tag and preserve its attributes:\n\n${scriptTag}\n\nIf the project has a signup success handler, optionally add trail.track("signup") after signup succeeds. If it creates a payment checkout, pass trail.visitorId() as revtrail_vid metadata when creating that checkout. Do not add either call where the project has no matching flow. Then tell me what file you changed and ask me to open my site so I can confirm the first event appears in the Revtrail dashboard.`;

  async function copy(value: string, key: "script" | "prompt") {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="dashboard-card install-card" id="install">
      <div className="install-header">
        <div>
          <h2>{welcome ? "Install Revtrail on your site" : "Install"}</h2>
          <p>
            Add this script to your site’s root document. It starts sending pageviews as soon as you
            deploy.
          </p>
        </div>
        <button
          className="dashboard-button dashboard-button-secondary copy-prompt"
          onClick={() => copy(prompt, "prompt")}
          type="button"
        >
          <CopyIcon /> {copied === "prompt" ? "Prompt copied" : "Copy prompt for your AI agent"}
        </button>
      </div>

      <div className="code-tabs" role="tablist" aria-label="Installation instructions">
        {(Object.keys(tabLabels) as InstallTab[]).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className="code-tab"
            onClick={() => setTab(key)}
          >
            {tabLabels[key]}
          </button>
        ))}
      </div>
      <div className="code-block">
        <code>{codeByTab[tab]}</code>
        <button className="code-copy" type="button" onClick={() => copy(scriptTag, "script")}>
          <CopyIcon /> {copied === "script" ? "Copied" : "Copy script"}
        </button>
      </div>
      <p className="install-local-note">
        Testing on localhost? Add <code>data-allow-localhost</code> to the script tag.
      </p>

      <LiveInstallStatus siteId={site.id} />
    </section>
  );
}

function CopyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="7" y="6" width="9" height="11" rx="1.7" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M12.5 6V4.8c0-.9-.7-1.6-1.6-1.6H5.2c-.9 0-1.6.7-1.6 1.6v7.1c0 .9.7 1.6 1.6 1.6H7"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
