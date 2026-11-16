"use client";

import { useRouter } from "next/navigation";
import { BarList, ModalDialog, PillLink } from "@/components/dashboard/ui";
import type { LandingPageItem } from "@/lib/queries/sources";
import { formatCount } from "./format";
import styles from "./sources.module.css";

/** Referrer drill-down. Open state lives in the URL (`ref`), so it is shareable. */
export function LandingDialog({
  referrer,
  items,
  closeHref,
  moreHref,
  moreLabel,
}: {
  referrer: string;
  items: LandingPageItem[];
  closeHref: string;
  moreHref: string | null;
  moreLabel: string;
}) {
  const router = useRouter();
  const maxVisitors = Math.max(...items.map((item) => item.visitors), 1);
  return (
    <ModalDialog
      title={`Landing pages from ${referrer === "direct" ? "Direct" : referrer}`}
      onClose={() => router.push(closeHref, { scroll: false })}
    >
      <p className={styles.dialogNote}>First page visited in each session.</p>
      <BarList
        variant="pages"
        columns={[{ label: "Visitors" }, { label: "Sessions" }]}
        empty="No landing pages for this referrer in the selected range."
        items={items.map((item) => ({
          key: item.path,
          label: item.path,
          share: item.visitors / maxVisitors,
          cells: [formatCount(item.visitors), formatCount(item.sessions)],
        }))}
      />
      {moreHref ? (
        <div className={styles.dialogFooter}>
          <PillLink href={moreHref}>{moreLabel}</PillLink>
        </div>
      ) : null}
    </ModalDialog>
  );
}
