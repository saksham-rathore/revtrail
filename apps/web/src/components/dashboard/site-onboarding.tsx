"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

export function SiteOnboarding({ isAdditional = false }: { isAdditional?: boolean }) {
  const router = useRouter();
  const [timezone, setTimezone] = useState("UTC");
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const browserTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (browserTimezone) setTimezone(browserTimezone);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const response = await fetch("/api/sites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, domain, timezone }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? "We couldn't add that site. Check the details and try again.");
        return;
      }
      router.push(`/dashboard/${result.site.id}/settings?welcome=1`);
      router.refresh();
    } catch {
      setError("We couldn't reach Revtrail. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="revtrail-dashboard onboarding-screen">
      <header className="onboarding-topbar">
        <Link href="/dashboard" className="dashboard-brand">
          <TrailMark />
          <span>Revtrail</span>
        </Link>
      </header>
      <main className="onboarding-wrap">
        <section className="dashboard-card onboarding-card">
          <div className="onboarding-mark" aria-hidden="true">
            <TrailIcon />
          </div>
          <h1>{isAdditional ? "Add another website" : "Add your website"}</h1>
          <p>
            Start with your site details. We’ll help you add the lightweight tracker in the next
            step.
          </p>

          <form className="site-form" onSubmit={submit}>
            <div className="dashboard-field">
              <label htmlFor="site-name">Site name</label>
              <input
                id="site-name"
                className="dashboard-input"
                autoComplete="organization"
                maxLength={80}
                placeholder="Acme"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div className="dashboard-field">
              <label htmlFor="site-domain">Website domain</label>
              <input
                id="site-domain"
                className="dashboard-input"
                autoComplete="url"
                inputMode="url"
                maxLength={300}
                placeholder="example.com"
                required
                value={domain}
                onChange={(event) => setDomain(event.target.value)}
              />
              <p className="dashboard-help">
                Use your public website address. We’ll remove paths and www automatically.
              </p>
            </div>
            <div className="dashboard-field">
              <label htmlFor="site-timezone">Reporting timezone</label>
              <input
                id="site-timezone"
                className="dashboard-input"
                autoComplete="off"
                maxLength={100}
                placeholder="America/New_York"
                required
                value={timezone}
                onChange={(event) => setTimezone(event.target.value)}
              />
              <p className="dashboard-help">
                Dates and comparisons follow this timezone. You can change it later.
              </p>
            </div>
            {error && (
              <p className="dashboard-error" role="alert">
                {error}
              </p>
            )}
            <div className="form-actions">
              <Button type="submit" disabled={saving} className="dashboard-button">
                {saving ? "Adding site…" : "Continue to install"}
              </Button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}

function TrailIcon() {
  return (
    <svg width="23" height="23" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 18.5c4.1-.2 4.8-11.2 10.1-11.2 2.2 0 3.8 1.6 3.8 3.7 0 4.2-7.2 4.4-7.2 7.5 0 1.2.9 2 2.2 2 1.7 0 2.8-1.1 4-2.7"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <circle cx="4" cy="18.5" r="1.4" fill="currentColor" />
    </svg>
  );
}

function TrailMark() {
  return (
    <svg className="dashboard-brand-mark" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path
        d="M5 20.5c4.8-.2 5.5-12.4 11.8-12.4 2.5 0 4.4 1.8 4.4 4.2 0 4.7-8.4 4.9-8.4 8.4 0 1.4 1.1 2.3 2.5 2.3 2 0 3.3-1.3 4.7-3.1"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="5" cy="20.5" r="1.6" fill="currentColor" />
    </svg>
  );
}
