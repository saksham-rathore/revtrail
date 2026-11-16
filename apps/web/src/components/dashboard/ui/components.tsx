"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { type CSSProperties, type ReactNode, useEffect, useRef } from "react";
import dataStyles from "./data.module.css";
import { MetricInfo } from "./metric-info";
import overviewStyles from "./overview-panels.module.css";
import { Card } from "./primitives";

const EASE = [0.16, 1, 0.3, 1] as const;

/** Small page heading with a description and optional right-hand content. */
export function Intro({
  title,
  children,
  aside,
}: {
  title: string;
  children?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <header className={dataStyles.intro}>
      <div>
        <h2>{title}</h2>
        {children ? <p>{children}</p> : null}
      </div>
      {aside}
    </header>
  );
}

/** Crossfades its children whenever the key changes. */
export function FadeSwap({ k, children }: { k: string; children: ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      key={k}
      initial={reduced ? false : { opacity: 0, y: 3 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.18, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

/** URL-driven tabs with the same pill shape as the dashboard tabs. */
export function LinkTabs({
  label,
  tabs,
  current,
}: {
  label: string;
  tabs: { key: string; label: string; href: string }[];
  current: string;
}) {
  return (
    <nav className={dataStyles.tabs} aria-label={label}>
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          scroll={false}
          className={dataStyles.tab}
          aria-current={current === tab.key ? "page" : undefined}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

/** Native, centred details dialog used by dashboard lists and panels. */
export function DetailsDialog({
  title,
  onClose,
  children,
  variant = "data",
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  variant?: "data" | "overview";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    dialog.focus();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  const dialogStyles = variant === "overview" ? overviewStyles : dataStyles;
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: clicking the native dialog backdrop dismisses it; Escape is handled by onCancel.
    <dialog
      ref={ref}
      tabIndex={-1}
      className={dialogStyles.dialog}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        closeRef.current();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeRef.current();
      }}
    >
      <header className={dialogStyles.dialogHeader}>
        <strong>{title}</strong>
        <button type="button" onClick={onClose} aria-label="Close details">
          ×
        </button>
      </header>
      <div className={dialogStyles.dialogBody}>{children}</div>
    </dialog>
  );
}

export const ModalDialog = DetailsDialog;

export function PillButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" className={dataStyles.pill} onClick={onClick}>
      {children}
    </button>
  );
}

export function PillLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} scroll={false} className={dataStyles.pill}>
      {children}
    </Link>
  );
}

/** Colored change text with an arrow, used in KPI cards and tables. */
export function Change({
  value,
  invert = false,
  newLabel = "New",
}: {
  value: number | null;
  invert?: boolean;
  newLabel?: string;
}) {
  if (value === null) return <span className={dataStyles.changeQuiet}>{newLabel}</span>;
  const rounded = Math.round(value);
  if (rounded === 0) return <span className={dataStyles.changeQuiet}>0%</span>;
  const good = invert ? rounded < 0 : rounded > 0;
  return (
    <span className={good ? dataStyles.changeGood : dataStyles.changeBad}>
      <svg viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <path
          d={
            rounded > 0
              ? "M2 8.5 5.1 5.4l2 2L10 4.5M6.9 4.5H10v3.1"
              : "M2 3.5 5.1 6.6l2-2L10 7.5M6.9 7.5H10V4.4"
          }
        />
      </svg>
      {rounded > 0 ? "+" : "−"}
      {Math.abs(rounded)}%
    </span>
  );
}

export function KpiRow({
  label,
  children,
  variant = "data",
}: {
  label: string;
  children: ReactNode;
  variant?: "data" | "overview";
}) {
  if (variant === "overview") {
    return (
      <fieldset className={overviewStyles.kpiGrid}>
        <legend className={overviewStyles.visuallyHidden}>{label}</legend>
        {children}
      </fieldset>
    );
  }
  return (
    <section className={dataStyles.kpiGrid} aria-label={label}>
      {children}
    </section>
  );
}

export function KpiCard({
  variant = "data",
  id,
  label,
  definition,
  index,
  value,
  footer,
  selected,
  onClick,
  ariaLabel,
  title,
  metric,
}: {
  variant?: "data" | "overview";
  id: string;
  label: string;
  definition: string;
  index: number;
  value: ReactNode;
  footer: ReactNode;
  selected?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
  title?: string;
  metric?: string;
}) {
  const reduced = useReducedMotion();
  if (variant === "overview") {
    return (
      <motion.button
        type="button"
        className={overviewStyles.kpiCard}
        data-selected={selected}
        data-metric={metric}
        aria-pressed={selected}
        aria-describedby={id}
        aria-label={ariaLabel}
        title={title ?? definition}
        onClick={onClick}
        initial={reduced ? false : { opacity: 0.9, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduced ? 0 : 0.32, delay: reduced ? 0 : index * 0.04, ease: EASE }}
      >
        <span className={overviewStyles.kpiTopline}>
          <span className={overviewStyles.kpiLabel}>{label}</span>
          <MetricInfo id={id} definition={definition} />
        </span>
        <span className={overviewStyles.kpiInner}>
          <strong className={overviewStyles.kpiValue}>{value}</strong>
          {footer}
        </span>
      </motion.button>
    );
  }
  return (
    <motion.article
      className={dataStyles.kpiCard}
      aria-describedby={id}
      initial={reduced ? false : { opacity: 0.9, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.32, delay: reduced ? 0 : index * 0.04, ease: EASE }}
    >
      <span className={dataStyles.kpiTopline}>
        <span className={dataStyles.kpiLabel}>{label}</span>
        <MetricInfo id={id} definition={definition} />
      </span>
      <span className={dataStyles.kpiInner}>
        <strong className={dataStyles.kpiValue}>{value}</strong>
        <span className={dataStyles.kpiFooter}>{footer}</span>
      </span>
    </motion.article>
  );
}

export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon?: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  if (icon) {
    return (
      <section className={dataStyles.emptyState}>
        <span className={dataStyles.emptyIcon} aria-hidden="true">
          {icon}
        </span>
        <h3>{title}</h3>
        {children ? <p>{children}</p> : null}
        {action}
      </section>
    );
  }
  return (
    <Card className={dataStyles.plainEmpty}>
      <h2>{title}</h2>
      {children ? <p>{children}</p> : null}
      {action}
    </Card>
  );
}

export function ArrowIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={dataStyles.arrow}>
      <path d="M4.5 10h10M10.5 5.5 15 10l-4.5 4.5" />
    </svg>
  );
}

export function ActionLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link className={dataStyles.actionLink} href={href}>
      {children}
      <ArrowIcon />
    </Link>
  );
}

export function colorVar(index: number): CSSProperties {
  return { "--seg": `var(--seg-${(index % 7) + 1})` } as CSSProperties;
}
