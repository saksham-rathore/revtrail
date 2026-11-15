"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

type Site = { id: string; domain: string };

export function DeleteSiteForm({ site }: { site: Site }) {
  const router = useRouter();
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDeleting(true);
    setError("");
    try {
      const response = await fetch(`/api/sites/${site.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain: confirmation }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? "Could not delete this site.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Could not reach Revtrail. Check your connection and try again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <form className="delete-form" onSubmit={submit}>
      <p className="dashboard-help">
        Type <strong>{site.domain}</strong> to confirm. All analytics data for this site will be
        deleted.
      </p>
      <div className="delete-confirm-row">
        <div className="dashboard-field">
          <label htmlFor="delete-domain">Confirm domain</label>
          <input
            id="delete-domain"
            className="dashboard-input"
            autoComplete="off"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
          />
        </div>
        <button
          className="dashboard-button dashboard-button-danger"
          type="submit"
          disabled={deleting || confirmation !== site.domain}
        >
          {deleting ? "Deleting…" : "Delete site"}
        </button>
      </div>
      {error && (
        <p className="dashboard-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
