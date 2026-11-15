"use client";

import { useState } from "react";
import styles from "./sources.module.css";

export function SourceAvatar({ label, host }: { label: string; host: string | null }) {
  const [failed, setFailed] = useState(false);
  const initial = label.trim().charAt(0).toUpperCase() || "?";

  if (!host || failed) {
    return (
      <span className={styles.avatarFallback} aria-hidden="true">
        {initial}
      </span>
    );
  }

  return (
    <span className={styles.avatar} aria-hidden="true">
      <img
        src={`https://icons.duckduckgo.com/ip3/${encodeURIComponent(host)}.ico`}
        alt=""
        onError={() => setFailed(true)}
      />
    </span>
  );
}
