"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { PlanId } from "@/lib/plans";
import styles from "./billing.module.css";

export function BillingControls({
  action,
  label,
  plan,
  disabled = false,
  className,
}: {
  action: "checkout" | "change" | "portal";
  label: string;
  plan?: PlanId;
  disabled?: boolean;
  className: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function submit() {
    if (disabled || pending) return;
    setPending(true);
    setError("");
    setMessage("");
    try {
      const endpoint =
        action === "portal"
          ? "/api/billing/portal"
          : action === "change"
            ? "/api/billing/change-plan"
            : "/api/billing/checkout";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        ...(plan ? { body: JSON.stringify({ plan }) } : {}),
      });
      const result = (await response.json().catch(() => ({}))) as {
        url?: string;
        scheduled?: boolean;
        error?: string;
      };
      if (!response.ok) throw new Error(result.error || "Billing request failed. Try again.");
      if (result.url) {
        window.location.assign(result.url);
        return;
      }
      setMessage(
        result.scheduled
          ? "Plan change scheduled for your next billing date."
          : "Your plan change was submitted.",
      );
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Billing request failed. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={styles.controlWrap}>
      <button className={className} type="button" onClick={submit} disabled={disabled || pending}>
        {pending ? "Please wait…" : label}
      </button>
      {error && (
        <span className="dashboard-error" role="alert">
          {error}
        </span>
      )}
      {message && (
        <span className="dashboard-help" role="status">
          {message}
        </span>
      )}
    </div>
  );
}
