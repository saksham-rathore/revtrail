"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { BarList, Columns, PillTabs, TabsWrap } from "@/components/dashboard/ui";
import type { PropertyBreakdown } from "@/lib/queries/events";
import styles from "./events-view.module.css";

/** One BarList per event property, switched with pill tabs. */
export function EventProperties({
  properties,
  eventName,
}: {
  properties: PropertyBreakdown[];
  eventName: string;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  if (!properties.length) {
    return <p className={styles.detailEmpty}>No properties were sent with this event.</p>;
  }
  const active = properties.find((property) => property.key === selected) ?? properties[0];
  if (!active) return null;
  const total = active.values.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className={styles.properties} key={eventName}>
      <div className={styles.propertiesBar}>
        <TabsWrap>
          <PillTabs
            label="Event properties"
            tabs={properties.map((property) => ({ value: property.key, label: property.key }))}
            value={active.key}
            onChange={setSelected}
          />
        </TabsWrap>
        <Columns labels={["Count", "Share"]} />
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={active.key}
          initial={{ opacity: 0.72, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -2 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
        >
          <BarList
            layout="realtime"
            kind="events"
            ariaLabel={`${active.key} values`}
            empty="No values recorded."
            items={active.values.map(({ value, count }) => ({
              key: value || "__empty__",
              label: value || "Empty value",
              value: count,
              extra: [total ? `${Math.round((count / total) * 100)}%` : "0%"],
            }))}
          />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
