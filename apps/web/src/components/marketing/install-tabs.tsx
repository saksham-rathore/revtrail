"use client";

import { type KeyboardEvent, useRef, useState } from "react";
import { CopyButton } from "@/components/marketing/copy-button";

const installCode =
  '<script defer src="https://e.revtrail.app/trail.js" data-site="site_…"></script>';
const agentPrompt =
  "Claude Code or Cursor: install Revtrail on this project, choose the correct root document file, use the deferred script from https://e.revtrail.app/trail.js, and ask me for the site ID from my Revtrail dashboard.";

const tabs = [
  { id: "script", label: "Script tag" },
  { id: "agent", label: "Ask your agent" },
] as const;

export function InstallTabs() {
  const [active, setActive] = useState<(typeof tabs)[number]["id"]>("script");
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next =
      event.key === "ArrowRight" ? (active === "script" ? 1 : 0) : active === "script" ? 1 : 0;
    const nextTab = tabs[next];
    setActive(nextTab.id);
    buttons.current[next]?.focus();
  }

  return (
    <div className="mk-install-tabs">
      <div className="mk-tab-list" role="tablist" aria-label="Choose an installation method">
        {tabs.map((tab, index) => (
          <button
            aria-controls={`mk-panel-${tab.id}`}
            aria-selected={active === tab.id}
            className="mk-tab"
            id={`mk-tab-${tab.id}`}
            key={tab.id}
            onClick={() => setActive(tab.id)}
            onKeyDown={handleKeyDown}
            ref={(element) => {
              buttons.current[index] = element;
            }}
            role="tab"
            tabIndex={active === tab.id ? 0 : -1}
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </div>
      {active === "script" ? (
        <div
          aria-labelledby="mk-tab-script"
          className="mk-tab-panel"
          id="mk-panel-script"
          role="tabpanel"
        >
          <pre>
            <code>{installCode}</code>
          </pre>
          <CopyButton value={installCode} label="Copy tag" />
          <p>
            Replace <code>site_…</code> with the site ID from your dashboard.
          </p>
        </div>
      ) : (
        <div
          aria-labelledby="mk-tab-agent"
          className="mk-tab-panel mk-agent-panel"
          id="mk-panel-agent"
          role="tabpanel"
        >
          <p>{agentPrompt}</p>
          <CopyButton value={agentPrompt} label="Copy prompt" />
          <span className="mk-agent-client-note">Works with Claude Code and Cursor</span>
        </div>
      )}
    </div>
  );
}
