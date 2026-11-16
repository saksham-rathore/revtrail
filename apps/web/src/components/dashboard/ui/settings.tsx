import Link from "next/link";
import type {
  ButtonHTMLAttributes,
  ComponentProps,
  CSSProperties,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from "react";
import { ChevronIcon } from "./icons";
import styles from "./settings.module.css";

/** Vertical stack of settings sections. */
export function SettingsStack({ children }: { children: ReactNode }) {
  return <div className={styles.stack}>{children}</div>;
}

/**
 * Settings section: an outer card with a title row, an inner panel for the content and an optional
 * footer row. Mirrors the nested outer/inner surfaces used on the Overview.
 */
export function Section({
  id,
  title,
  titleId,
  description,
  actions,
  foot,
  tone,
  index = 0,
  plain = false,
  children,
  ...rest
}: {
  title: ReactNode;
  titleId?: string;
  description?: ReactNode;
  actions?: ReactNode;
  foot?: ReactNode;
  tone?: "danger";
  index?: number;
  /** Render children directly instead of inside the inner panel. */
  plain?: boolean;
} & Omit<ComponentProps<"section">, "title">) {
  return (
    <section
      id={id}
      className={styles.section}
      data-tone={tone}
      style={{ "--i": index } as CSSProperties}
      aria-labelledby={titleId}
      {...rest}
    >
      <div className={styles.sectionHead}>
        <div>
          <h2 id={titleId} className={styles.sectionTitle}>
            {title}
          </h2>
          {description && <p className={styles.sectionDesc}>{description}</p>}
        </div>
        {actions && <div className={styles.sectionActions}>{actions}</div>}
      </div>
      {plain ? children : <div className={styles.inner}>{children}</div>}
      {foot && <div className={styles.sectionFoot}>{foot}</div>}
    </section>
  );
}

/** Additional inner panel below the first one in a section (use with `plain`). */
export function Inner({ children }: { children: ReactNode }) {
  return <div className={styles.inner}>{children}</div>;
}

export function Form({
  narrow = false,
  className = "",
  ...props
}: ComponentProps<"form"> & { narrow?: boolean }) {
  return (
    <form className={`${styles.form} ${narrow ? styles.formNarrow : ""} ${className}`} {...props} />
  );
}

export function Field({
  label,
  htmlFor,
  help,
  error,
  children,
}: {
  label: ReactNode;
  htmlFor?: string;
  help?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={styles.field}>
      {htmlFor ? (
        <label className={styles.label} htmlFor={htmlFor}>
          {label}
        </label>
      ) : (
        <span className={styles.label}>{label}</span>
      )}
      {children}
      {error ? (
        <p className={styles.fieldError} role="alert">
          {error}
        </p>
      ) : (
        help && <p className={styles.help}>{help}</p>
      )}
    </div>
  );
}

export function Input({
  mono = false,
  invalid = false,
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { mono?: boolean; invalid?: boolean }) {
  return (
    <input
      className={`${styles.input} ${mono ? styles.mono : ""} ${className}`}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export function Select({ children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={styles.selectWrap}>
      <select className={styles.select} {...props}>
        {children}
      </select>
      <ChevronIcon />
    </div>
  );
}

export function CheckRow({ children, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={styles.checkRow}>
      <input {...props} />
      <span>{children}</span>
    </label>
  );
}

type Variant = "primary" | "secondary" | "danger" | "ghost";
function buttonClass(variant: Variant, small: boolean, block: boolean) {
  return `${styles.button} ${styles[variant]} ${small ? styles.small : ""} ${block ? styles.block : ""}`;
}

export function Button({
  variant = "primary",
  small = false,
  block = false,
  loading = false,
  children,
  type = "button",
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  small?: boolean;
  block?: boolean;
  loading?: boolean;
}) {
  return (
    <button
      type={type}
      className={buttonClass(variant, small, block)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <span className={styles.spinner} aria-hidden="true" />}
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = "secondary",
  small = false,
  block = false,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; small?: boolean; block?: boolean }) {
  return <Link className={buttonClass(variant, small, block)} {...props} />;
}

export function Notice({
  tone,
  children,
  role,
}: {
  tone: "danger" | "success" | "warning" | "info";
  children: ReactNode;
  role?: "alert" | "status";
}) {
  return (
    <p
      className={styles.notice}
      data-tone={tone}
      role={role ?? (tone === "danger" ? "alert" : "status")}
    >
      {children}
    </p>
  );
}

/** Divided list living inside the inner panel (edge to edge). */
export function Rows({ children }: { children: ReactNode }) {
  return <div className={styles.rows}>{children}</div>;
}

export function Row({
  lead,
  title,
  meta,
  actions,
}: {
  lead?: ReactNode;
  title: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className={styles.row}>
      <div className={styles.rowMain}>
        {lead}
        <div className={styles.rowText}>
          <strong>{title}</strong>
          {meta && <span>{meta}</span>}
        </div>
      </div>
      {actions && <div className={styles.rowActions}>{actions}</div>}
    </div>
  );
}

export function IconTile({ children }: { children: ReactNode }) {
  return <span className={styles.iconTile}>{children}</span>;
}

export function Avatar({ children, label }: { children: ReactNode; label: string }) {
  return (
    <span className={styles.avatar} role="img" aria-label={label}>
      {children}
    </span>
  );
}

export { styles as settingsStyles };
