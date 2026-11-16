"use client";

import { motion, useReducedMotion } from "motion/react";
import { projectWorldPoint } from "@/components/ui/world-map";
import { COUNTRY_COORDS } from "./country-coords";
import styles from "./realtime-map.module.css";

type MapCountry = { code: string; name: string; visitors: number };

/** Themed dotted world map with a pulsing marker per visiting country. */
export function RealtimeMap({ countries }: { countries: MapCountry[] }) {
  const reduced = useReducedMotion();
  const peak = Math.max(...countries.map((country) => country.visitors), 1);
  const markers = countries.flatMap((country) => {
    const coords = COUNTRY_COORDS[country.code];
    if (!coords) return [];
    const point = projectWorldPoint({ lat: coords[0], lng: coords[1] });
    return [{ ...country, left: point.x / 2, top: point.y }];
  });

  return (
    <div className={styles.map}>
      <div
        className={styles.dots}
        role="img"
        aria-label={
          markers.length
            ? `World map with live visitors in ${markers.map((marker) => marker.name).join(", ")}`
            : "World map with no live visitors"
        }
      />
      {markers.map((marker, index) => {
        const size = 8 + Math.round((marker.visitors / peak) * 8);
        return (
          <motion.span
            key={marker.code}
            className={styles.marker}
            style={{ left: `${marker.left}%`, top: `${marker.top}%`, width: size, height: size }}
            title={`${marker.name}: ${marker.visitors} ${marker.visitors === 1 ? "visitor" : "visitors"}`}
            initial={reduced ? false : { opacity: 0, scale: 0.3 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: reduced ? 0 : 0.36, delay: reduced ? 0 : index * 0.04 }}
          >
            <span className={styles.pulse} style={{ animationDelay: `${(index % 5) * 0.35}s` }} />
          </motion.span>
        );
      })}
    </div>
  );
}
