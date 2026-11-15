import { TRACKER_URL } from "@/lib/public-env";

const DEMO_SITE_ID = "site_demo";

export function DemoInstallPreview() {
  const scriptTag = `<script defer src="${TRACKER_URL}/trail.js" data-site="${DEMO_SITE_ID}"></script>`;
  const prompt = `You are working in my project. Detect its framework and add the Revtrail analytics script to the root document head or root layout, using the right place for this project. Add this exact script tag and preserve its attributes:\n\n${scriptTag}\n\nThen tell me which file you changed and ask me to open my site so I can confirm the first event appears in the Revtrail dashboard.`;

  return (
    <section className="dashboard-card install-card demo-install-card">
      <div className="install-header">
        <div>
          <h2>Install</h2>
          <p>Preview the setup instructions for a sample site.</p>
        </div>
      </div>
      <div className="demo-install-block">
        <h3>Script tag</h3>
        <pre className="code-block">
          <code>{scriptTag}</code>
        </pre>
      </div>
      <div className="demo-install-block">
        <h3>AI prompt</h3>
        <pre className="demo-install-prompt">
          <code>{prompt}</code>
        </pre>
      </div>
      <p className="install-local-note">
        This is a read-only preview. It does not change any site settings.
      </p>
    </section>
  );
}
