"use client";

import type { ReactNode } from "react";
import { LiveInstallStatus } from "@/components/dashboard/live-install-status";
import { CodeTabs, CopyButton, Inner, Section, settingsStyles } from "@/components/dashboard/ui";
import { TRACKER_URL } from "@/lib/public-env";

type InstallTab = "html" | "next" | "vite";

export function buildInstall(siteId: string) {
  const scriptTag = `<script defer src="${TRACKER_URL}/trail.js" data-site="${siteId}"></script>`;
  const tabs: { value: InstallTab; label: string; code: string; copyValue: string }[] = [
    {
      value: "html",
      label: "HTML",
      code: `<!-- Add this inside your <head> -->\n${scriptTag}`,
      copyValue: scriptTag,
    },
    {
      value: "next",
      label: "Next.js",
      code: `// Add to app/layout.tsx or pages/_document.tsx\n${scriptTag}`,
      copyValue: scriptTag,
    },
    {
      value: "vite",
      label: "React (Vite)",
      code: `// Add to index.html inside <head>\n${scriptTag}`,
      copyValue: scriptTag,
    },
  ];
  const prompt = `You are working in my project. Detect its framework and add the Revtrail analytics script to the root document head or root layout, using the right place for this project (Next.js App Router, Next.js Pages Router, React/Vite, Astro, or plain HTML). Add this exact script tag and preserve its attributes:\n\n${scriptTag}\n\nIf the project has a signup success handler, optionally add trail.track("signup") after signup succeeds. If it creates a payment checkout, pass trail.visitorId() as revtrail_vid metadata when creating that checkout. Do not add either call where the project has no matching flow. Then tell me what file you changed and ask me to open my site so I can confirm the first event appears in the Revtrail dashboard.`;
  return { scriptTag, tabs, prompt };
}

/** Install card: tabbed snippet, AI prompt and a slot for the live status. */
export function InstallCard({
  siteId,
  welcome = false,
  status,
  note,
  index = 0,
}: {
  siteId: string;
  welcome?: boolean;
  status: ReactNode;
  note?: ReactNode;
  index?: number;
}) {
  const { tabs, prompt } = buildInstall(siteId);
  return (
    <Section
      id="install"
      index={index}
      title={welcome ? "Install Revtrail on your site" : "Install"}
      description="Add this script to your site’s root document. It starts sending pageviews as soon as you deploy."
      actions={
        <CopyButton
          value={prompt}
          label="Copy prompt for your AI agent"
          copiedLabel="Prompt copied"
          icon={false}
          small
          variant="secondary"
        />
      }
      plain
      foot={
        note ?? (
          <span>
            Testing on localhost? Add{" "}
            <code className={settingsStyles.inlineCode}>data-allow-localhost</code> to the script
            tag.
          </span>
        )
      }
    >
      <Inner>
        <CodeTabs label="Installation instructions" tabs={tabs} copyLabel="Copy script" />
      </Inner>
      <Inner>{status}</Inner>
    </Section>
  );
}

export function InstallSetup({
  site,
  welcome,
}: {
  site: { id: string; domain: string };
  welcome: boolean;
}) {
  return (
    <InstallCard
      siteId={site.id}
      welcome={welcome}
      status={<LiveInstallStatus siteId={site.id} />}
    />
  );
}
