import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock, DocsPage } from "@/components/marketing/docs-layout";

export const metadata: Metadata = {
  title: "MCP server",
  description: "Connect Claude Code, Cursor, or another MCP client to Revtrail analytics.",
};

const toc = [
  { id: "what-it-does", title: "What it does" },
  { id: "create-a-key", title: "Create a key" },
  { id: "connect-a-client", title: "Connect a client" },
  { id: "tools", title: "Available tools" },
  { id: "example-prompts", title: "Example prompts" },
  { id: "security", title: "Security" },
];

const endpoint = "https://YOUR_APP_URL/api/mcp";

export default function McpDocsPage() {
  return (
    <DocsPage
      title="MCP server"
      description="Connect an AI agent to your Revtrail sites over Streamable HTTP. The agent can help install tracking, verify events, and summarize analytics without exposing raw event rows."
      toc={toc}
    >
      <section id="what-it-does">
        <h2>What it does</h2>
        <p>
          Revtrail's MCP server gives compatible AI clients a small set of site setup and analytics
          tools at <code>/api/mcp</code>. Results are aggregated and include the selected period,
          units, comparisons, and a short summary.
        </p>
      </section>

      <section id="create-a-key">
        <h2>Create a key</h2>
        <ol>
          <li>
            Open <Link href="/dashboard/account/api-keys">Account → API keys</Link> in your Revtrail
            dashboard.
          </li>
          <li>
            Create a named key. Read-only is the default; choose read and write only when the agent
            needs to create sites or prepare a Dodo connection.
          </li>
          <li>Choose all sites or select the sites this key can access.</li>
          <li>
            Copy the key when it is shown. Revtrail stores only its hash, so the full secret cannot
            be viewed again.
          </li>
        </ol>
      </section>

      <section id="connect-a-client">
        <h2>Connect a client</h2>
        <h3>Claude Code</h3>
        <p>Run the command with your Revtrail app URL and the key you just created.</p>
        <CodeBlock
          language="Shell"
          code={`claude mcp add --transport http revtrail ${endpoint} --header "Authorization: Bearer rt_live_YOUR_KEY"`}
        />

        <h3>Cursor</h3>
        <p>
          Add this server to your project's <code>.cursor/mcp.json</code> file.
        </p>
        <CodeBlock
          language="JSON · .cursor/mcp.json"
          code={`{\n  "mcpServers": {\n    "revtrail": {\n      "url": "${endpoint}",\n      "headers": {\n        "Authorization": "Bearer rt_live_YOUR_KEY"\n      }\n    }\n  }\n}`}
        />

        <h3>Other MCP clients</h3>
        <p>Use the Streamable HTTP transport with the endpoint URL and bearer header.</p>
        <CodeBlock
          language="HTTP"
          code={`POST ${endpoint}\nAuthorization: Bearer rt_live_YOUR_KEY\nContent-Type: application/json`}
        />
      </section>

      <section id="tools">
        <h2>Available tools</h2>
        <ul>
          <li>
            <code>list_sites</code> — list sites this key can access and whether they have data.
          </li>
          <li>
            <code>create_site</code> — create a site within the account plan limit; requires a write
            key.
          </li>
          <li>
            <code>get_install_instructions</code> — return a framework-specific install snippet and
            file location.
          </li>
          <li>
            <code>verify_install</code> — wait for a pageview and return a troubleshooting hint if
            it does not arrive.
          </li>
          <li>
            <code>verify_event</code> — wait for a named custom event.
          </li>
          <li>
            <code>connect_payments</code> — prepare Dodo webhook setup and the checkout metadata
            snippet; requires a write key.
          </li>
          <li>
            <code>get_overview</code> — visitors, pageviews, sessions, bounce rate, and average
            session duration.
          </li>
          <li>
            <code>get_sources</code> — top channels, referrers, and UTM values.
          </li>
          <li>
            <code>get_pages</code> — top, entry, and exit pages.
          </li>
          <li>
            <code>get_events</code> — custom event counts, visitors, and conversion rates.
          </li>
          <li>
            <code>get_revenue</code> — attributed totals, sources, transactions, and paying
            visitors.
          </li>
          <li>
            <code>compare_periods</code> — compare a range with its previous matching period.
          </li>
          <li>
            <code>get_realtime</code> — a compact live snapshot of the last 30 minutes.
          </li>
        </ul>
      </section>

      <section id="example-prompts">
        <h2>Example prompts</h2>
        <ul>
          <li>“Add Revtrail to this project and verify it.”</li>
          <li>“Where did my paying customers come from last week?”</li>
        </ul>
      </section>

      <section id="security">
        <h2>Security</h2>
        <ul>
          <li>
            Keys are read only by default. Write access is required for site creation and payment
            connection instructions.
          </li>
          <li>
            Every site request is checked against the key's site scope and the account that owns it.
          </li>
          <li>
            Keys are shown once, stored as hashes, and can be revoked from Account → API keys.
          </li>
          <li>The server returns compact, precomputed summaries instead of raw event rows.</li>
          <li>There are no delete tools, billing tools, or account-settings tools.</li>
          <li>
            Keep keys and Dodo webhook signing secrets out of source control. Paste a Dodo secret
            only into the site's Revtrail integration form.
          </li>
        </ul>
      </section>
    </DocsPage>
  );
}
