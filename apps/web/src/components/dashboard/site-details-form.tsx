"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";

type Site = { id: string; name: string; domain: string; timezone: string };

export function SiteDetailsForm({ site }: { site: Site }) {
  const router = useRouter();
  const [name, setName] = useState(site.name);
  const [timezone, setTimezone] = useState(site.timezone);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setError("");
    try {
      const response = await fetch(`/api/sites/${site.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, timezone }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? "Could not save your changes.");
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError("Could not reach Revtrail. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="settings-form-grid" onSubmit={submit}>
      <div className="dashboard-field">
        <label htmlFor="settings-name">Site name</label>
        <input
          id="settings-name"
          className="dashboard-input"
          maxLength={80}
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      <div className="dashboard-field">
        <span className="field-label">Domain</span>
        <div className="settings-domain-box">
          <strong>{site.domain}</strong>
          <span>To track a different domain, create a new site.</span>
        </div>
      </div>
      <div className="dashboard-field">
        <label htmlFor="settings-timezone">Reporting timezone</label>
        <input
          id="settings-timezone"
          className="dashboard-input"
          maxLength={100}
          required
          value={timezone}
          onChange={(event) => setTimezone(event.target.value)}
        />
        <p className="dashboard-help">
          Use an IANA timezone such as America/Los_Angeles or Europe/Paris.
        </p>
      </div>
      {error && (
        <p className="dashboard-error" role="alert">
          {error}
        </p>
      )}
      {saved && (
        <p className="dashboard-help" role="status">
          Changes saved.
        </p>
      )}
      <div>
        <Button className="dashboard-button" disabled={saving} type="submit">
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
