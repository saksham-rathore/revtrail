import type { Metadata } from "next";
import { CodeBlock, DocsPage } from "@/components/marketing/docs-layout";

export const metadata: Metadata = {
  title: "Install",
  description:
    "Install the Revtrail script in HTML, Next.js, React/Vite, Astro, Vue/Nuxt, or WordPress.",
};

const toc = [
  { id: "html", title: "HTML" },
  { id: "next-app-router", title: "Next.js App Router" },
  { id: "next-pages-router", title: "Next.js Pages Router" },
  { id: "react-vite", title: "React / Vite" },
  { id: "astro", title: "Astro" },
  { id: "vue-nuxt", title: "Vue / Nuxt" },
  { id: "wordpress", title: "WordPress" },
];

const tag =
  '<script defer src="https://YOUR_TRACKER_HOST/trail.js" data-site="YOUR_SITE_ID"></script>';

export default function InstallPage() {
  return (
    <DocsPage
      title="Install"
      description="The same deferred script works across frameworks. Replace the example tracker host and site ID with the values in your Revtrail dashboard."
      toc={toc}
    >
      <section id="html">
        <h2>HTML</h2>
        <p>
          Place the script inside the document <code>&lt;head&gt;</code>.
        </p>
        <CodeBlock language="HTML" code={tag} />
      </section>
      <section id="next-app-router">
        <h2>Next.js App Router</h2>
        <p>
          Add the tag to the root layout’s <code>&lt;head&gt;</code> in <code>app/layout.tsx</code>.
        </p>
        <CodeBlock
          language="TypeScript · app/layout.tsx"
          code={`import type { ReactNode } from "react";\n\nexport default function RootLayout({ children }: { children: ReactNode }) {\n  return (\n    <html lang="en">\n      <head>\n        <script defer src="https://YOUR_TRACKER_HOST/trail.js" data-site="YOUR_SITE_ID" />\n      </head>\n      <body>{children}</body>\n    </html>\n  );\n}`}
        />
      </section>
      <section id="next-pages-router">
        <h2>Next.js Pages Router</h2>
        <p>
          Put the script in the shared document head in <code>pages/_document.tsx</code>.
        </p>
        <CodeBlock
          language="TypeScript · pages/_document.tsx"
          code={`import { Html, Head, Main, NextScript } from "next/document";\n\nexport default function Document() {\n  return (\n    <Html lang="en">\n      <Head>\n        <script defer src="https://YOUR_TRACKER_HOST/trail.js" data-site="YOUR_SITE_ID" />\n      </Head>\n      <body>\n        <Main />\n        <NextScript />\n      </body>\n    </Html>\n  );\n}`}
        />
      </section>
      <section id="react-vite">
        <h2>React / Vite</h2>
        <p>
          Add the script to the <code>&lt;head&gt;</code> in the project’s root{" "}
          <code>index.html</code>.
        </p>
        <CodeBlock
          language="HTML · index.html"
          code={`<!doctype html>\n<html lang="en">\n  <head>\n    <script defer src="https://YOUR_TRACKER_HOST/trail.js" data-site="YOUR_SITE_ID"></script>\n  </head>\n  <body>\n    <div id="root"></div>\n    <script type="module" src="/src/main.tsx"></script>\n  </body>\n</html>`}
        />
      </section>
      <section id="astro">
        <h2>Astro</h2>
        <p>Add the script to the shared layout that renders your document head.</p>
        <CodeBlock
          language="Astro · src/layouts/BaseLayout.astro"
          code={`---\nconst { title } = Astro.props;\n---\n<html lang="en">\n  <head>\n    <meta charset="utf-8" />\n    <title>{title}</title>\n    <script defer src="https://YOUR_TRACKER_HOST/trail.js" data-site="YOUR_SITE_ID"></script>\n  </head>\n  <body><slot /></body>\n</html>`}
        />
      </section>
      <section id="vue-nuxt">
        <h2>Vue / Nuxt</h2>
        <p>
          For Nuxt, add the script to the shared app head in <code>nuxt.config.ts</code>.
        </p>
        <CodeBlock
          language="TypeScript · nuxt.config.ts"
          code={`export default defineNuxtConfig({\n  app: {\n    head: {\n      script: [\n        {\n          src: "https://YOUR_TRACKER_HOST/trail.js",\n          defer: true,\n          "data-site": "YOUR_SITE_ID",\n        },\n      ],\n    },\n  },\n});`}
        />
        <p>
          In a Vue app without Nuxt, add the same tag to the root HTML file that contains the app
          mount element.
        </p>
      </section>
      <section id="wordpress">
        <h2>WordPress</h2>
        <p>
          Add this to your theme’s <code>functions.php</code> or a small site-specific plugin to
          print the tag in the document head.
        </p>
        <CodeBlock
          language="PHP"
          code={`add_action('wp_head', function () {\n    ?>\n    <script defer src="https://YOUR_TRACKER_HOST/trail.js" data-site="YOUR_SITE_ID"></script>\n    <?php\n});`}
        />
      </section>
    </DocsPage>
  );
}
