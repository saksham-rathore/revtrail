import type { Metadata } from "next";
import { CodeBlock, DocsPage } from "@/components/marketing/docs-layout";

export const metadata: Metadata = {
  title: "Proxy through your domain",
  description:
    "Serve Revtrail's script and collection endpoint through your domain to avoid third-party tracker blocklists.",
};

const toc = [
  { id: "why-proxy", title: "Why proxy" },
  { id: "nextjs", title: "Next.js App Router" },
  { id: "script-tag", title: "Plain script tag" },
  { id: "other-platforms", title: "Other platforms" },
  { id: "privacy", title: "Privacy" },
];

export default function ProxyingPage() {
  return (
    <DocsPage
      title="Proxy through your domain"
      description="Serve the tracker script and send events through a path on your own domain, such as https://myapp.com/_rt/script.js and https://myapp.com/_rt/collect."
      toc={toc}
    >
      <section id="why-proxy">
        <h2>Why proxy</h2>
        <p>
          Ad blockers often block requests to third-party analytics domains. A first-party proxy
          serves the same script and collection requests from your domain, where those domain-based
          blocklists are less likely to match them.
        </p>
      </section>

      <section id="nextjs">
        <h2>Next.js App Router</h2>
        <p>
          Add the catch-all route and enable the proxy on the component. The route serves
          <code> /_rt/script.js</code> from Revtrail and forwards <code>POST /_rt/collect</code>{" "}
          with the visitor IP and available Vercel or Cloudflare geo hints.
        </p>
        <CodeBlock
          language="TypeScript"
          code={`// app/_rt/[...path]/route.ts
import { createRevtrailProxy } from "revtrail/next";

const proxy = createRevtrailProxy({
  trackerUrl: "https://e.revtrail.app",
});

export const GET = proxy.GET;
export const POST = proxy.POST;`}
        />
        <CodeBlock
          language="TSX"
          code={`// app/layout.tsx
import { Revtrail } from "revtrail/next";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Revtrail site="YOUR_SITE_ID" proxy />
        {children}
      </body>
    </html>
  );
}`}
        />
        <p>
          The <code>proxy</code> prop sends events to <code>/_rt/collect</code>. To render a script
          tag yourself, <code>revtrailScriptProps(&#123; site: "YOUR_SITE_ID" &#125;)</code> returns
          the <code>src</code>, <code>data-site</code>, and <code>data-api</code> attributes.
        </p>
      </section>

      <section id="script-tag">
        <h2>Plain script tag</h2>
        <p>
          Configure your host to serve <code>/_rt/script.js</code> from Revtrail and forward
          collection requests to <code>https://e.revtrail.app/collect</code>. Point
          <code> data-api</code> at the local proxy path. The path is kept and
          <code> /collect</code> is appended automatically.
        </p>
        <CodeBlock
          language="HTML"
          code={`<script
  defer
  src="https://myapp.com/_rt/script.js"
  data-site="YOUR_SITE_ID"
  data-api="/_rt"
></script>`}
        />
      </section>

      <section id="other-platforms">
        <h2>Other platforms</h2>
        <h3>Cloudflare Worker route</h3>
        <p>
          Bind this Worker to <code>myapp.com/_rt/*</code>. It forwards the client IP and location
          hints so the tracker can apply its per-client proxy limits and attribute geo accurately.
        </p>
        <CodeBlock
          language="TypeScript"
          code={`export default {
  async fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (request.method === "GET" && path === "/_rt/script.js") {
      const script = await fetch("https://e.revtrail.app/trail.js");
      return new Response(script.body, {
        status: script.status,
        headers: {
          "content-type": script.headers.get("content-type") ?? "application/javascript",
          "cache-control": "public, max-age=3600",
        },
      });
    }
    if (request.method !== "POST" || path !== "/_rt/collect") {
      return new Response(null, { status: 404 });
    }

    const headers = new Headers({
      "x-revtrail-client-ip": request.headers.get("cf-connecting-ip") ?? "",
    });
    const country = request.cf?.country;
    const region = request.cf?.region;
    const city = request.cf?.city;
    if (country) headers.set("x-revtrail-country", country);
    if (region) headers.set("x-revtrail-region", region);
    if (city) headers.set("x-revtrail-city", city);
    const userAgent = request.headers.get("user-agent");
    if (userAgent) headers.set("user-agent", userAgent);
    return fetch("https://e.revtrail.app/collect", {
      method: "POST",
      headers,
      body: request.body,
    });
  },
};`}
        />

        <h3>Vercel rewrites</h3>
        <CodeBlock
          language="JSON"
          code={`{
  "rewrites": [
    { "source": "/_rt/script.js", "destination": "https://e.revtrail.app/trail.js" },
    { "source": "/_rt/collect", "destination": "https://e.revtrail.app/collect" }
  ]
}`}
        />
        <p>
          Rewrites are a quick setup, but they do not add the proxy headers used for visitor geo and
          per-client rate limits. Use the Next.js <code>createRevtrailProxy</code> route handler
          when you need those hints.
        </p>

        <h3>Netlify redirects</h3>
        <CodeBlock
          language="TEXT"
          code={`# _redirects
/_rt/script.js  https://e.revtrail.app/trail.js  200
/_rt/collect    https://e.revtrail.app/collect  200`}
        />

        <h3>nginx</h3>
        <CodeBlock
          language="NGINX"
          code={`location /_rt/ {
  proxy_ssl_server_name on;
  proxy_set_header Host e.revtrail.app;
  proxy_set_header User-Agent $http_user_agent;
  proxy_set_header X-Revtrail-Client-Ip $remote_addr;
  rewrite ^/_rt/script\\.js$ /trail.js break;
  rewrite ^/_rt/collect$ /collect break;
  proxy_pass https://e.revtrail.app;
}`}
        />
      </section>

      <section id="privacy">
        <h2>Privacy</h2>
        <p>
          The proxy forwards an IP address only for rate limiting and geo enrichment. Revtrail never
          stores either the visitor IP or the proxy server IP in event or session data. User agents
          are parsed for browser and device details, then discarded.
        </p>
      </section>
    </DocsPage>
  );
}
