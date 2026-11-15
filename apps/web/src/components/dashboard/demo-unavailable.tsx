import Link from "next/link";

export function DemoUnavailable() {
  return (
    <main className="revtrail-dashboard demo-unavailable">
      <section className="dashboard-card demo-unavailable-card">
        <h1>Demo is being prepared</h1>
        <p>Sample analytics data is not available yet. Please check back soon.</p>
        <Link href="/" className="dashboard-button">
          Back to Revtrail
        </Link>
      </section>
    </main>
  );
}
