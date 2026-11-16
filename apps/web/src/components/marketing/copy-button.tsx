"use client";

import { useState } from "react";

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
      window.setTimeout(() => setState("idle"), 1800);
    } catch {
      setState("error");
      window.setTimeout(() => setState("idle"), 2400);
    }
  }

  return (
    <button
      aria-label={state === "copied" ? `${label}: copied` : label}
      className="copy-button"
      type="button"
      onClick={copy}
    >
      <span>{state === "copied" ? "Copied" : state === "error" ? "Copy unavailable" : label}</span>
      <span className="visually-hidden" role="status" aria-live="polite">
        {state === "copied"
          ? "Copied to clipboard."
          : state === "error"
            ? "Clipboard access was unavailable."
            : ""}
      </span>
    </button>
  );
}
