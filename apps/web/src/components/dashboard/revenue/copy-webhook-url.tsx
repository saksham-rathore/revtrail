"use client";

import { useState } from "react";
import styles from "./payments-settings.module.css";

export function CopyWebhookUrl({ value }: { value: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  }

  return (
    <button className={styles.copyButton} type="button" onClick={copy} aria-live="polite">
      {status === "copied" ? "Copied" : status === "error" ? "Copy failed" : "Copy"}
    </button>
  );
}
