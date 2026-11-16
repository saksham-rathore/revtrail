import styles from "../ui/data.module.css";

/** Route loading state shared by the Sources and Revenue pages. */
export function PageSkeleton({ label, kpis = false }: { label: string; kpis?: boolean }) {
  return (
    <div className={styles.skeletonPage} role="status" aria-label={label} aria-busy="true">
      {kpis ? (
        <div className={styles.skeletonKpis} aria-hidden="true">
          {["a", "b", "c", "d", "e"].map((key) => (
            <span key={key} className={styles.skeletonBlock} style={{ height: 135 }} />
          ))}
        </div>
      ) : null}
      <span
        className={styles.skeletonBlock}
        style={{ height: kpis ? 338 : 200 }}
        aria-hidden="true"
      />
      <span className={styles.skeletonBlock} style={{ height: 386 }} aria-hidden="true" />
    </div>
  );
}
