"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import type { ApiKeyActionState } from "@/app/dashboard/account/api-keys/actions";
import { createApiKeyAction, revokeApiKeyAction } from "@/app/dashboard/account/api-keys/actions";
import styles from "./api-keys-view.module.css";

type SiteOption = { id: string; name: string; domain: string };
type ApiKeyItem = {
  id: string;
  name: string;
  prefix: string;
  scope: "read" | "write";
  siteIds: string[] | null;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
  sites: SiteOption[];
  siteScope: string;
};

const initialState: ApiKeyActionState = { error: null, created: null };

export function ApiKeysView({
  keys,
  sites,
  appUrl,
}: {
  keys: ApiKeyItem[];
  sites: SiteOption[];
  appUrl: string;
}) {
  const [state, createAction, creating] = useActionState(createApiKeyAction, initialState);
  const [siteMode, setSiteMode] = useState<"all" | "selected">("all");
  const [selectedSites, setSelectedSites] = useState<string[]>([]);
  const [pendingId, setPendingId] = useState("");
  const [notice, setNotice] = useState("");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const created = state.created;
  const claudeCommand = created
    ? `claude mcp add --transport http revtrail ${appUrl}/api/mcp --header "Authorization: Bearer ${created.key}"`
    : "";
  const cursorConfig = created
    ? JSON.stringify(
        {
          mcpServers: {
            revtrail: {
              url: `${appUrl}/api/mcp`,
              headers: { Authorization: `Bearer ${created.key}` },
            },
          },
        },
        null,
        2,
      )
    : "";

  function toggleSite(siteId: string) {
    setSelectedSites((current) =>
      current.includes(siteId) ? current.filter((id) => id !== siteId) : [...current, siteId],
    );
  }

  function revoke(id: string, name: string) {
    if (!window.confirm(`Revoke “${name}”? MCP clients using this key will stop working.`)) return;
    setPendingId(id);
    setNotice("");
    startTransition(async () => {
      try {
        const result = await revokeApiKeyAction(id);
        setNotice(result.revoked ? "API key revoked." : "This API key was already revoked.");
        router.refresh();
      } catch {
        setNotice("Could not revoke this key. Reload the page and try again.");
      } finally {
        setPendingId("");
      }
    });
  }

  return (
    <div className="account-layout">
      <section className="dashboard-card account-section">
        <div className="account-section-header">
          <h2>Create an API key</h2>
          <p>
            Use a key to connect Claude Code, Cursor, or another MCP client to your Revtrail data.
          </p>
        </div>
        <form action={createAction} className={styles.keyForm}>
          <div className={styles.keyFormGrid}>
            <div className="dashboard-field">
              <label htmlFor="api-key-name">Key name</label>
              <input
                id="api-key-name"
                className="dashboard-input"
                name="name"
                maxLength={80}
                placeholder="Claude Code on my laptop"
                required
              />
            </div>
            <div className="dashboard-field">
              <label htmlFor="api-key-scope">Permission</label>
              <select
                id="api-key-scope"
                className="dashboard-input"
                name="scope"
                defaultValue="read"
              >
                <option value="read">Read only</option>
                <option value="write">Read and write</option>
              </select>
            </div>
          </div>

          <fieldset className={styles.siteChoices}>
            <legend>Site access</legend>
            <label className={styles.radioRow}>
              <input
                type="radio"
                name="siteMode"
                value="all"
                checked={siteMode === "all"}
                onChange={() => setSiteMode("all")}
              />
              <span>All current and future sites</span>
            </label>
            <label className={styles.radioRow}>
              <input
                type="radio"
                name="siteMode"
                value="selected"
                checked={siteMode === "selected"}
                onChange={() => setSiteMode("selected")}
              />
              <span>Only selected sites</span>
            </label>
          </fieldset>

          {siteMode === "selected" &&
            (sites.length > 0 ? (
              <div className={styles.siteOptionList}>
                {sites.map((site) => (
                  <label className={styles.siteOption} key={site.id}>
                    <input
                      type="checkbox"
                      name="siteId"
                      value={site.id}
                      checked={selectedSites.includes(site.id)}
                      onChange={() => toggleSite(site.id)}
                    />
                    <span>
                      <strong>{site.name}</strong>
                      <small>{site.domain}</small>
                    </span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="dashboard-help">You do not have any sites to select yet.</p>
            ))}

          {state.error && (
            <p className="dashboard-error" role="alert">
              {state.error}
            </p>
          )}
          <div className="account-form-actions">
            <button
              className="dashboard-button"
              type="submit"
              disabled={creating || (siteMode === "selected" && selectedSites.length === 0)}
            >
              {creating ? "Creating key…" : "Create API key"}
            </button>
            <p className="dashboard-help">
              New keys are read only unless you choose read and write.
            </p>
          </div>
        </form>

        {created && (
          <section className={styles.issuedKey} aria-labelledby="issued-key-heading">
            <div>
              <h3 className={styles.issuedHeading} id="issued-key-heading">
                Your key is ready
              </h3>
              <p>Copy the key and configuration now. The secret is shown only after creation.</p>
            </div>
            <CopyValue value={created.key} label="Copy key" />
            <div className={styles.configGrid}>
              <ConfigBlock title="Claude Code" value={claudeCommand} />
              <ConfigBlock title="Cursor · mcp.json" value={cursorConfig} />
            </div>
          </section>
        )}
      </section>

      <section className="dashboard-card account-section">
        <div className="account-section-header">
          <h2>Your API keys</h2>
          <p>Keys are stored as hashes. Revoke a key as soon as you no longer need it.</p>
        </div>
        {keys.length > 0 ? (
          <div className={styles.keyList}>
            {keys.map((key) => (
              <div
                className={`${styles.keyRow}${key.revokedAt ? ` ${styles.revoked}` : ""}`}
                key={key.id}
              >
                <div className={styles.keyIdentity}>
                  <strong>{key.name}</strong>
                  <code>{key.prefix}…</code>
                </div>
                <div className={styles.keyDetails}>
                  <strong>{key.scope === "read" ? "Read only" : "Read and write"}</strong>
                  <span>Created {formatDate(key.createdAt)}</span>
                  <span>
                    {key.lastUsedAt ? `Last used ${formatDate(key.lastUsedAt)}` : "Never used"}
                  </span>
                  {key.revokedAt && (
                    <span className={styles.revokedBadge}>Revoked {formatDate(key.revokedAt)}</span>
                  )}
                </div>
                <div className={styles.keySites}>
                  <strong>{key.siteScope}</strong>
                  <span>
                    {key.sites.length > 0
                      ? key.sites.map(({ name, domain }) => `${name} · ${domain}`).join(", ")
                      : "No sites available"}
                  </span>
                </div>
                <div className={styles.keyActions}>
                  {!key.revokedAt && (
                    <button
                      className={`dashboard-button dashboard-button-secondary ${styles.dangerButton}`}
                      type="button"
                      disabled={isPending && pendingId === key.id}
                      onClick={() => revoke(key.id, key.name)}
                    >
                      {isPending && pendingId === key.id ? "Revoking…" : "Revoke"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className={styles.emptyKeys}>
            No API keys yet. Create a read-only key to connect an MCP client.
          </p>
        )}
        <p className={styles.statusMessage} role="status">
          {notice}
        </p>
      </section>
    </div>
  );
}

function CopyValue({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const [copyMessage, setCopyMessage] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopyMessage("");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
      setCopyMessage("Clipboard access is blocked. Select and copy the key manually.");
    }
  }

  return (
    <>
      <div className={styles.keyValue}>
        <code>{value}</code>
        <button className={styles.copyButton} type="button" onClick={copy}>
          {copied ? "Copied" : label}
        </button>
      </div>
      {copyMessage && (
        <p className={styles.copyError} role="status">
          {copyMessage}
        </p>
      )}
    </>
  );
}

function ConfigBlock({ title, value }: { title: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const [copyMessage, setCopyMessage] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopyMessage("");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
      setCopyMessage("Clipboard access is blocked. Select and copy the configuration manually.");
    }
  }

  return (
    <div className={styles.configBlock}>
      <strong>{title}</strong>
      <pre className={styles.configCode}>
        <code>{value}</code>
      </pre>
      <button className={styles.copyButton} type="button" onClick={copy}>
        {copied ? "Copied" : "Copy configuration"}
      </button>
      {copyMessage && (
        <p className={styles.copyError} role="status">
          {copyMessage}
        </p>
      )}
    </div>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(value),
  );
}
