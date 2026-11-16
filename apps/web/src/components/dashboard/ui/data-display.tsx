"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import dataStyles from "./data.module.css";
import overviewStyles from "./overview-panels.module.css";
import realtimeStyles from "./realtime.module.css";

const EASE = [0.16, 1, 0.3, 1] as const;

export type PanelVariant = "data" | "realtime" | "overview";

/** Shared dashboard panel. Data and realtime variants retain their established page styling. */
export function Panel({
  variant = "data",
  title,
  lead,
  tabs,
  columns,
  actions,
  end,
  order = 0,
  label,
  bodyClassName = "",
  bodyStyle,
  toolbar,
  footer,
  className = "",
  compact = false,
  children,
}: {
  variant?: PanelVariant;
  title?: string | undefined;
  lead?: ReactNode;
  tabs?: ReactNode;
  columns?: ReactNode;
  actions?: ReactNode;
  end?: ReactNode;
  order?: number;
  label?: string | undefined;
  bodyClassName?: string | undefined;
  bodyStyle?: CSSProperties | undefined;
  toolbar?: ReactNode;
  footer?: ReactNode;
  className?: string;
  compact?: boolean;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  if (variant === "realtime") {
    return (
      <motion.section
        className={`${realtimeStyles.panel} ${className}`}
        aria-label={label ?? title}
        initial={reduced ? false : { opacity: 0.94, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduced ? 0 : 0.34, delay: reduced ? 0 : order * 0.04, ease: EASE }}
      >
        <div className={realtimeStyles.toolbar}>
          <div className={realtimeStyles.toolbarLead}>
            {title && <h2 className={realtimeStyles.title}>{title}</h2>}
            {lead}
            {tabs}
          </div>
          {(columns || actions || end || toolbar) && (
            <div className={realtimeStyles.toolbarEnd}>
              {columns}
              {end}
              {actions}
              {toolbar}
            </div>
          )}
        </div>
        <div className={`${realtimeStyles.body} ${bodyClassName}`} style={bodyStyle}>
          {children}
        </div>
        {footer}
      </motion.section>
    );
  }

  if (variant === "data")
    return (
      <motion.section
        className={`${dataStyles.panel} ${className}`}
        aria-label={label}
        initial={reduced ? false : { opacity: 0.94, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduced ? 0 : 0.34, delay: reduced ? 0 : order * 0.04, ease: EASE }}
      >
        {toolbar || title || lead || tabs || columns || actions || end ? (
          <div className={`${dataStyles.toolbar} ${compact ? dataStyles.toolbarCompact : ""}`}>
            {toolbar ?? (
              <>
                <span>
                  {title}
                  {lead}
                  {tabs}
                </span>
                <span>
                  {columns}
                  {end}
                  {actions}
                </span>
              </>
            )}
          </div>
        ) : null}
        <div className={`${dataStyles.inner} ${bodyClassName}`} style={bodyStyle}>
          {children}
        </div>
        {footer ? <div className={dataStyles.footer}>{footer}</div> : null}
      </motion.section>
    );

  return (
    <motion.section
      className={`${overviewStyles.panel} ${className}`}
      aria-label={label ?? title}
      initial={reduced ? false : { opacity: 0.94, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.34, delay: reduced ? 0 : order * 0.04, ease: EASE }}
    >
      {toolbar ? <div className={overviewStyles.panelToolbar}>{toolbar}</div> : null}
      <div className={overviewStyles.panelRows}>{children}</div>
      {footer}
    </motion.section>
  );
}

export type BarColumn = { label: string; hideOnMobile?: boolean };

export type BarItem = {
  key: string;
  label: string;
  sub?: string | null;
  icon?: ReactNode;
  /** Bar width relative to the largest item, from 0 to 1. */
  share: number;
  cells: ReactNode[];
  href?: string;
  hrefLabel?: string;
  selected?: boolean;
};

export type BarListItem = {
  key: string;
  label: string;
  /** Value that drives the bar width and first numeric column. */
  value: number;
  extra?: ReactNode[];
  hideExtraOnMobile?: boolean[];
  icon?: ReactNode;
  href?: string;
  selected?: boolean;
  valueLabel?: ReactNode;
};

export type OverviewBarListItem = {
  key: string;
  label: string;
  value: number;
  kind: "pages" | "sources" | "events";
  mode: "pages" | "sources" | "events" | "locations" | "devices";
  cells: ReactNode[];
  icon?: ReactNode;
  shareLabel?: string;
  shareTitle?: string;
};

type DetailsAction = { label?: string; onClick: () => void };

/** Ranked list for source/revenue data and realtime pages, with shared links and detail actions. */
export function BarList({
  layout = "data",
  variant = "pages",
  columns = [],
  items,
  kind = "pages",
  empty,
  head = true,
  max = 8,
  ariaLabel,
  details,
}: {
  /** Visual family used by data lists. */
  variant?: "pages" | "sources" | "events" | "neutral" | "money";
  /** Page-specific row layout, independent of the visual family. */
  layout?: "data" | "realtime" | "overview";
  columns?: BarColumn[];
  items: BarItem[] | BarListItem[] | OverviewBarListItem[];
  kind?: "pages" | "sources" | "events" | "neutral";
  empty: string;
  head?: boolean;
  max?: number;
  ariaLabel?: string;
  details?: DetailsAction;
}) {
  const reduced = useReducedMotion();
  if (items.length === 0) {
    const emptyStyle =
      layout === "data"
        ? dataStyles.empty
        : layout === "overview"
          ? overviewStyles.panelEmpty
          : realtimeStyles.empty;
    return (
      <>
        <p className={emptyStyle}>{empty}</p>
        {details && layout === "overview" ? (
          <DetailsButton label={details.label} onClick={details.onClick} variant="overview" />
        ) : null}
      </>
    );
  }

  if (layout === "data") {
    const dataItems = items as BarItem[];
    return (
      <div
        className={dataStyles.list}
        data-tone={variant}
        data-details={details ? "true" : undefined}
      >
        {head ? (
          <div className={dataStyles.listHead} aria-hidden="true">
            <span />
            <span className={dataStyles.stats}>
              {columns.map((column) => (
                <span key={column.label} data-hide-sm={column.hideOnMobile ? "" : undefined}>
                  {column.label}
                </span>
              ))}
            </span>
          </div>
        ) : null}
        <ol className={dataStyles.rows} aria-label={ariaLabel}>
          {dataItems.map((item, index) => {
            const width = `${Math.min(100, Math.max(item.share > 0 ? 1.5 : 0, item.share * 100))}%`;
            const body = (
              <>
                <span className={dataStyles.name} title={item.label}>
                  {item.icon}
                  <span className={dataStyles.truncate}>{item.label}</span>
                  {item.sub ? <span className={dataStyles.sub}>{item.sub}</span> : null}
                </span>
                <span className={dataStyles.stats}>
                  {item.cells.map((cell, cellIndex) => (
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: table columns are positional
                      key={cellIndex}
                      data-hide-sm={columns[cellIndex]?.hideOnMobile ? "" : undefined}
                    >
                      {cell}
                    </span>
                  ))}
                </span>
              </>
            );
            return (
              <li
                key={item.key}
                className={dataStyles.row}
                data-selected={item.selected || undefined}
              >
                <motion.span
                  className={dataStyles.fill}
                  aria-hidden="true"
                  style={{ width, transformOrigin: "left" }}
                  initial={reduced ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{
                    duration: reduced ? 0 : 0.52,
                    delay: reduced ? 0 : index * 0.035,
                    ease: EASE,
                  }}
                />
                {item.href ? (
                  <Link
                    href={item.href}
                    scroll={false}
                    className={`${dataStyles.content} ${dataStyles.contentLink}`}
                    aria-label={item.hrefLabel}
                  >
                    {body}
                  </Link>
                ) : (
                  <div className={dataStyles.content}>{body}</div>
                )}
              </li>
            );
          })}
        </ol>
        {details ? (
          <>
            <span className={dataStyles.listFade} aria-hidden="true" />
            <div className={dataStyles.listFooter}>
              <DetailsButton label={details.label} onClick={details.onClick} variant="data" />
            </div>
          </>
        ) : null}
      </div>
    );
  }

  if (layout === "overview") {
    const overviewItems = items as OverviewBarListItem[];
    const top = Math.max(...overviewItems.map((item) => item.value), 0.001);
    const visibleOverviewItems = overviewItems.slice(0, max);
    return (
      <div>
        <ol className={overviewStyles.rankedItems} aria-label={ariaLabel}>
          {visibleOverviewItems.map((item, index) => {
            const width = Math.min(100, Math.max(0, (item.value / top) * 100));
            return (
              <li className={overviewStyles.rankedRow} data-kind={item.kind} key={item.key}>
                <motion.span
                  className={overviewStyles.rowFill}
                  aria-hidden="true"
                  style={{ width: `${width}%`, transformOrigin: "left" }}
                  initial={reduced ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{
                    duration: reduced ? 0 : 0.52,
                    delay: reduced ? 0 : index * 0.035,
                    ease: EASE,
                  }}
                />
                <div className={overviewStyles.rowContent}>
                  <span className={overviewStyles.rankedName} title={item.label}>
                    {item.icon}
                    <span className={overviewStyles.truncate}>{item.label}</span>
                  </span>
                  <span className={overviewStyles.rowStats} data-mode={item.mode}>
                    {item.cells.map((cell, cellIndex) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: numeric columns are positional
                      <strong key={cellIndex}>{cell}</strong>
                    ))}
                  </span>
                  <span className={overviewStyles.rowShare} title={item.shareTitle}>
                    {item.shareLabel}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
        {details ? (
          <DetailsButton label={details.label} onClick={details.onClick} variant="overview" />
        ) : null}
      </div>
    );
  }

  const realtimeItems = items as BarListItem[];
  const visible = realtimeItems.slice(0, max);
  const top = Math.max(...visible.map((item) => item.value), 1);
  return (
    <>
      <ol className={realtimeStyles.list} aria-label={ariaLabel}>
        {visible.map((item, index) => {
          const content = (
            <>
              <span className={realtimeStyles.name} title={item.label}>
                {item.icon}
                <span className={realtimeStyles.truncate}>{item.label}</span>
              </span>
              <span className={realtimeStyles.stats}>
                <strong>{item.valueLabel ?? formatCount(item.value)}</strong>
                {item.extra?.map((value, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: numeric columns are positional
                  <strong key={i} data-hide-sm={item.hideExtraOnMobile?.[i] ? "" : undefined}>
                    {value}
                  </strong>
                ))}
              </span>
            </>
          );
          return (
            <li
              className={realtimeStyles.row}
              data-kind={kind}
              data-selected={item.selected ? "true" : undefined}
              key={item.key}
            >
              <motion.span
                className={realtimeStyles.fill}
                aria-hidden="true"
                style={{
                  width: `${Math.min(100, Math.max(2, (item.value / top) * 100))}%`,
                  transformOrigin: "left",
                }}
                initial={reduced ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{
                  duration: reduced ? 0 : 0.52,
                  delay: reduced ? 0 : index * 0.035,
                  ease: EASE,
                }}
              />
              {item.href ? (
                <Link
                  className={realtimeStyles.rowContent}
                  href={item.href}
                  scroll={false}
                  aria-current={item.selected ? "true" : undefined}
                >
                  {content}
                </Link>
              ) : (
                <div className={realtimeStyles.rowContent}>{content}</div>
              )}
            </li>
          );
        })}
      </ol>
      {details ? (
        <DetailsButton label={details.label} onClick={details.onClick} variant="realtime" />
      ) : null}
    </>
  );
}

export function Columns({
  labels,
  variant = "realtime",
}: {
  labels: Array<string | { full: string; short: string }>;
  variant?: "realtime" | "overview";
}) {
  const styles = variant === "overview" ? overviewStyles : realtimeStyles;
  return (
    <span className={variant === "overview" ? styles.columnLabels : styles.columns}>
      {labels.map((label) =>
        typeof label === "string" ? (
          <span key={label}>{label}</span>
        ) : (
          <span key={label.full}>
            <span className={variant === "overview" ? undefined : styles.full}>{label.full}</span>
            <span className={variant === "overview" ? undefined : styles.short}>{label.short}</span>
          </span>
        ),
      )}
    </span>
  );
}

export function TabsWrap({ children }: { children: ReactNode }) {
  return <div className={realtimeStyles.tabsWrap}>{children}</div>;
}

export function DetailsButton({
  label = "DETAILS",
  onClick,
  variant = "data",
}: {
  label?: string | undefined;
  onClick: () => void;
  variant?: "data" | "realtime" | "overview";
}) {
  const styles = variant === "overview" ? overviewStyles : dataStyles;
  const className = variant === "overview" ? styles.detailsButton : styles.pill;
  return (
    <button type="button" className={className} onClick={onClick}>
      {variant === "overview" ? "⛶  " : "⛶ "}
      {label}
    </button>
  );
}

export function formatCount(value: number): string {
  return new Intl.NumberFormat("en-US", {
    notation: value >= 10_000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(value);
}
