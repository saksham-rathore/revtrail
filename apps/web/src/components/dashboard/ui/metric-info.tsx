import styles from "./metric-info.module.css";

export function MetricInfo({ id, definition }: { id: string; definition: string }) {
  return (
    <span className={styles.root}>
      <span className={styles.infoIcon} aria-hidden="true">
        i
      </span>
      <span className={styles.tooltip} role="tooltip" id={id}>
        {definition}
      </span>
    </span>
  );
}
