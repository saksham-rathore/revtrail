import { ArrowLeftIcon, ButtonLink, TrailMark } from "@/components/dashboard/ui";
import styles from "./demo-unavailable.module.css";

export function DemoUnavailable() {
  return (
    <main className={styles.screen}>
      <section className={styles.card}>
        <div className={styles.inner}>
          <span className={styles.mark}>
            <TrailMark />
          </span>
          <h1>Demo is being prepared</h1>
          <p>Sample analytics data is not available yet. Please check back soon.</p>
          <ButtonLink href="/" variant="primary">
            <ArrowLeftIcon /> Back to Revtrail
          </ButtonLink>
        </div>
      </section>
    </main>
  );
}
