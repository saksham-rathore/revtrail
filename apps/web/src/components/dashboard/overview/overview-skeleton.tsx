import styles from "./overview.module.css";

export function OverviewSkeleton() {
  return (
    <div
      className={styles.skeletonPage}
      role="status"
      aria-label="Loading overview"
      aria-busy="true"
    >
      <div className={styles.skeletonKpis} aria-hidden="true">
        {["visitors", "pageviews", "bounce-rate", "avg-time", "revenue", "revenue-per-visitor"].map(
          (metric) => (
            <div className={styles.skeletonKpi} key={metric}>
              <div className={styles.skeletonKpiInner}>
                <span className={styles.skeletonLine} />
                <span className={styles.skeletonValue} />
                <span className={styles.skeletonBadge} />
              </div>
            </div>
          ),
        )}
      </div>
      <div className={styles.skeletonChart} aria-hidden="true">
        <span className={styles.skeletonLine} />
        <span className={styles.skeletonPlot} />
      </div>
      <div className={styles.skeletonPanels} aria-hidden="true">
        {["pages", "sources", "locations", "devices", "events"].map((panel) => (
          <div className={styles.skeletonPanel} key={panel}>
            <span className={styles.skeletonLine} />
            {["one", "two", "three", "four", "five"].map((row) => (
              <span className={styles.skeletonRow} key={row} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
