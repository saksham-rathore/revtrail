"use client";

import { useState } from "react";
import styles from "./events-view.module.css";

const snippet = 'trail.track("signup", { plan: "pro" })';

export function CopyEventSnippet() {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setFailed(false);
    } catch {
      setCopied(false);
      setFailed(true);
    }
    window.setTimeout(() => {
      setCopied(false);
      setFailed(false);
    }, 2_000);
  }

  return (
    <button className={styles.copyButton} type="button" onClick={copy}>
      {copied ? "Copied" : failed ? "Copy failed" : "Copy"}
    </button>
  );
}
