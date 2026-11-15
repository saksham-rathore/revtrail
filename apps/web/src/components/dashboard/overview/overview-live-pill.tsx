"use client";

import { useCallback, useEffect, useState } from "react";
import styles from "./overview.module.css";

export function OverviewLivePill({ apiBasePath }: { apiBasePath: string }) {
  const [online, setOnline] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(apiBasePath, { cache: "no-store" });
      if (!response.ok) throw new Error("Realtime snapshot unavailable");
      const snapshot = (await response.json()) as { onlineVisitors?: unknown };
      setOnline(typeof snapshot.onlineVisitors === "number" ? snapshot.onlineVisitors : 0);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [apiBasePath]);

  useEffect(() => {
    void refresh();
    const poll = window.setInterval(() => {
      if (!document.hidden) void refresh();
    }, 30_000);
    const onVisibilityChange = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [refresh]);

  return (
    <div className={styles.livePill} aria-live="polite">
      <span className={styles.liveDot} aria-hidden="true" />
      <span>
        {online === null
          ? failed
            ? "Live data unavailable"
            : "Checking live activity"
          : `${online} online now`}
      </span>
    </div>
  );
}
