"use client";

import Image from "next/image";
import { useState } from "react";
import styles from "./source-icon.module.css";

const KNOWN_HOSTS: Record<string, string> = {
  google: "google.com",
  "google search": "google.com",
  "x (twitter)": "x.com",
  twitter: "x.com",
  linkedin: "linkedin.com",
  facebook: "facebook.com",
  instagram: "instagram.com",
  reddit: "reddit.com",
  github: "github.com",
  chatgpt: "chatgpt.com",
  perplexity: "perplexity.ai",
  claude: "claude.ai",
};

export function SourceIcon({
  source,
  host,
  compact = false,
}: {
  source: string;
  host?: string | null;
  compact?: boolean;
}) {
  const resolvedHost = getHost(source, host);

  return (
    <span className={styles.icon} data-compact={compact} aria-hidden="true">
      {resolvedHost ? (
        <Favicon key={resolvedHost} host={resolvedHost} source={source} />
      ) : (
        <span>{source.trim().slice(0, 1).toUpperCase() || "?"}</span>
      )}
    </span>
  );
}

function Favicon({ host, source }: { host: string; source: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span>{source.trim().slice(0, 1).toUpperCase() || "?"}</span>;
  return (
    <Image
      src={`https://icons.duckduckgo.com/ip3/${encodeURIComponent(host)}.ico`}
      alt=""
      width={15}
      height={15}
      unoptimized
      onError={() => setFailed(true)}
    />
  );
}

function getHost(source: string, host?: string | null): string | null {
  const explicit = host?.trim().toLowerCase();
  if (explicit) {
    if (explicit === "direct" || explicit === "not set") return null;
    return explicit.replace(/^www\./, "");
  }
  const normalized = source.trim().toLowerCase();
  if (KNOWN_HOSTS[normalized]) return KNOWN_HOSTS[normalized] ?? null;
  if (!normalized || normalized === "direct" || normalized === "not set") return null;
  if (normalized.includes(".") && !/\s/.test(normalized)) {
    return normalized.replace(/^www\./, "");
  }
  return null;
}
