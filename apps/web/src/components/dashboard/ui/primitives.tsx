"use client";

import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import overviewStyles from "./overview-panels.module.css";
import styles from "./primitives.module.css";

/** Dashboard heading with optional status and actions. */
export function PageHeader({
  title,
  status,
  actions,
}: {
  title: ReactNode;
  status?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className={styles.header}>
      <div>
        <h1>{title}</h1>
        {status}
      </div>
      <div>{actions}</div>
    </header>
  );
}
/** Outer surface or a nested inner surface. */
export function Card({
  variant = "outer",
  className = "",
  heading,
  tabs,
  columns,
  actions,
  children,
  ...props
}: HTMLAttributes<HTMLElement> & {
  variant?: "outer" | "inner";
  heading?: ReactNode;
  tabs?: ReactNode;
  columns?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section
      className={`${styles.card} ${variant === "inner" ? styles.inner : ""} ${className}`}
      {...props}
    >
      {(heading || tabs || columns || actions) && (
        <div className={styles.cardHeader}>
          <div>
            {heading}
            {tabs}
          </div>
          <div>
            {columns}
            {actions}
          </div>
        </div>
      )}
      {children}
    </section>
  );
}
export function SectionGrid({ children }: { children: ReactNode }) {
  return <div className={styles.grid}>{children}</div>;
}
export function Skeleton({ className = "" }: { className?: string }) {
  return <span className={`${styles.skeleton} ${className}`} aria-hidden="true" />;
}
export function Badge({
  children,
  tone = "neutral",
  size = "default",
}: {
  children: ReactNode;
  tone?: "neutral" | "success" | "danger" | "accent";
  size?: "default" | "compact";
}) {
  return (
    <span className={styles.badge} data-tone={tone} data-size={size}>
      {children}
    </span>
  );
}
export const Tag = Badge;
export function IconButton({
  label,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button type="button" aria-label={label} title={label} className={styles.iconButton} {...props}>
      {children}
    </button>
  );
}
export function DataTable({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table} aria-label={label}>
        {children}
      </table>
    </div>
  );
}
export function PillTabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
  variant = "default",
}: {
  label: string;
  tabs: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  variant?: "default" | "overview";
}) {
  const tabStyles = variant === "overview" ? overviewStyles : styles;
  return (
    <div className={tabStyles.tabs} role="tablist" aria-label={label}>
      {tabs.map((tab) => (
        <button
          type="button"
          role="tab"
          key={tab.value}
          aria-selected={value === tab.value}
          className={variant === "overview" ? tabStyles.tab : undefined}
          onClick={() => onChange(tab.value)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
