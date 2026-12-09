"use client";

import NumberFlow, { usePrefersReducedMotion } from "@number-flow/react";
import { type ReactNode, useEffect, useState } from "react";
import {
  currencyDigits,
  formatDateTime,
  formatMoney,
  relativeTime,
} from "@/components/dashboard/sources/format";
import {
  Badge,
  type BarColumn,
  type BarItem,
  BarList,
  Change,
  KpiCard,
  KpiRow,
  ModalDialog,
  Panel,
  PillButton,
  SourceIcon,
} from "@/components/dashboard/ui";
import { flagEmoji } from "@/lib/flag-emoji";
import type { RecentRevenuePayment, RevenueMetric } from "@/lib/queries/revenue";
import styles from "./revenue-view.module.css";

const PREVIEW_ROWS = 7;
const PAYMENT_PREVIEW_ROWS = 10;

export type KpiInput = {
  key: string;
  label: string;
  definition: string;
  kind: "money" | "integer" | "percent";
  metric?: RevenueMetric;
  /** Value override for KPIs without a comparison metric. */
  value?: number;
  note?: string;
};

export function RevenueKpis({ kpis, currency }: { kpis: KpiInput[]; currency: string | null }) {
  const reduced = usePrefersReducedMotion();
  return (
    <KpiRow label="Revenue summary">
      {kpis.map((kpi, index) => {
        const value = kpi.metric?.current ?? kpi.value ?? 0;
        return (
          <KpiCard
            key={kpi.key}
            id={`revenue-kpi-${kpi.key}`}
            label={kpi.label}
            definition={kpi.definition}
            index={index}
            value={
              kpi.kind === "money" ? (
                currency ? (
                  <NumberFlow
                    value={value / 10 ** currencyDigits(currency)}
                    locales="en-US"
                    format={{
                      style: "currency",
                      currency,
                      minimumFractionDigits: currencyDigits(currency),
                      maximumFractionDigits: currencyDigits(currency),
                    }}
                    animated={!reduced}
                  />
                ) : (
                  "—"
                )
              ) : kpi.kind === "percent" ? (
                <NumberFlow
                  value={value * 100}
                  locales="en-US"
                  format={{ maximumFractionDigits: 1 }}
                  suffix="%"
                  animated={!reduced}
                />
              ) : (
                <NumberFlow
                  value={value}
                  locales="en-US"
                  format={{ maximumFractionDigits: 0 }}
                  animated={!reduced}
                />
              )
            }
            footer={
              kpi.metric ? (
                <Change value={kpi.metric.change} newLabel="New this period" />
              ) : (
                <span>{kpi.note}</span>
              )
            }
          />
        );
      })}
    </KpiRow>
  );
}

/** A ranked list panel with a DETAILS dialog when there are more rows than the preview. */
export function ListPanel({
  label,
  order,
  toolbar,
  columns,
  items,
  variant,
  empty,
}: {
  label: string;
  order: number;
  toolbar: ReactNode;
  columns: BarColumn[];
  items: BarItem[];
  variant: "pages" | "sources" | "money";
  empty: string;
}) {
  const [open, setOpen] = useState(false);
  const hasMore = items.length > PREVIEW_ROWS;
  return (
    <Panel label={label} order={order} toolbar={toolbar}>
      <BarList
        variant={variant}
        columns={columns}
        items={items.slice(0, PREVIEW_ROWS)}
        empty={empty}
        {...(hasMore ? { details: { label: "Details", onClick: () => setOpen(true) } } : {})}
      />
      {open && (
        <ModalDialog title={label} onClose={() => setOpen(false)}>
          <BarList variant={variant} columns={columns} items={items} empty={empty} />
        </ModalDialog>
      )}
    </Panel>
  );
}

export function PaymentsPanel({
  payments,
  order,
}: {
  payments: RecentRevenuePayment[];
  order: number;
}) {
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const hasMore = payments.length > PAYMENT_PREVIEW_ROWS;
  return (
    <Panel
      label="Recent payments"
      order={order}
      toolbar={
        <span className={styles.panelTitle}>
          Recent payments
          <span>Payments and refunds in this date range</span>
        </span>
      }
      footer={hasMore ? <PillButton onClick={() => setOpen(true)}>⛶ Details</PillButton> : null}
    >
      <PaymentsTable payments={payments.slice(0, PAYMENT_PREVIEW_ROWS)} now={now} />
      {open && (
        <ModalDialog title="Recent payments" onClose={() => setOpen(false)}>
          <PaymentsTable payments={payments} now={now} />
        </ModalDialog>
      )}
    </Panel>
  );
}

function PaymentsTable({
  payments,
  now,
}: {
  payments: RecentRevenuePayment[];
  now: number | null;
}) {
  if (payments.length === 0)
    return <p className={styles.noRows}>No payments in this date range.</p>;
  return (
    <table className={styles.payments}>
      <thead>
        <tr>
          <th scope="col">Amount</th>
          <th scope="col">Source</th>
          <th scope="col" className={styles.hideSm}>
            Country
          </th>
          <th scope="col">Time</th>
        </tr>
      </thead>
      <tbody>
        {payments.map((payment) => {
          const refund = payment.kind === "refund";
          // Cached demo data can arrive as an ISO string instead of a Date.
          const when = new Date(payment.occurredAt);
          const hasReferrer = payment.referrer !== "Direct" && payment.channel !== "Unattributed";
          return (
            <tr key={payment.paymentId}>
              <th scope="row" className={styles.amount} data-refund={refund || undefined}>
                <span>
                  {refund ? "−" : "+"}
                  {formatMoney(Math.abs(payment.amount), payment.currency)}
                </span>
                <Badge size="compact" tone={refund ? "danger" : "success"}>
                  {refund ? "Refund" : "Payment"}
                </Badge>
              </th>
              <td>
                <span className={styles.sourceCell}>
                  <SourceIcon
                    source={hasReferrer ? payment.referrer : payment.channel}
                    host={hasReferrer ? payment.referrer : null}
                    compact
                  />
                  <span className={styles.truncate}>
                    {hasReferrer ? `${payment.channel} · ${payment.referrer}` : payment.channel}
                  </span>
                </span>
              </td>
              <td className={styles.hideSm}>
                <span className={styles.country}>
                  {payment.country ? (
                    <>
                      <span role="img" aria-label={`${payment.country} flag`}>
                        {flagEmoji(payment.country)}
                      </span>
                      {payment.country}
                    </>
                  ) : (
                    "—"
                  )}
                </span>
              </td>
              <td className={styles.time}>
                <time dateTime={when.toISOString()} title={`${formatDateTime(when)} UTC`}>
                  {now === null ? "—" : relativeTime(when, now)}
                </time>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
