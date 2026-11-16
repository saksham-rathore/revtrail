"use client";

import { motion } from "motion/react";
import { useRef } from "react";
import WorldMap, { projectWorldPoint, type WorldMapConnection } from "@/components/ui/world-map";
import { TrailMark, useVisualMotion, type VisualProps, VisualRoot } from "./shared";

const node = { lat: 38.9, lng: -77.03, label: "Revtrail node" };

const visitors = [
  { country: "United States", lat: 37.77, lng: -122.42, labelX: 16, labelY: 43 },
  { country: "United Kingdom", lat: 51.51, lng: -0.13, labelX: 47, labelY: 34 },
  { country: "Germany", lat: 52.52, lng: 13.4, labelX: 68, labelY: 8 },
  { country: "Nigeria", lat: 6.52, lng: 3.38, labelX: 51, labelY: 60 },
  { country: "India", lat: 19.08, lng: 72.88, labelX: 73, labelY: 39 },
  { country: "Brazil", lat: -23.55, lng: -46.63, labelX: 36, labelY: 79 },
  { country: "Singapore", lat: 1.35, lng: 103.82, labelX: 82, labelY: 65 },
];

const connections: WorldMapConnection[] = visitors.map((visitor) => ({
  start: visitor,
  end: node,
}));

export function RealtimeMapVisual({ className }: VisualProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { active } = useVisualMotion(ref);
  const nodePoint = projectWorldPoint(node);

  return (
    <VisualRoot
      ref={ref}
      className={className}
      label="Dotted world map with live visitors in the United States, United Kingdom, Germany, Nigeria, India, Brazil, and Singapore, connected to a Revtrail node; 12 online now"
    >
      <WorldMap
        active={active}
        dots={connections}
        lineColor="var(--accent)"
        className="absolute left-[4%] top-[7%] w-[92%]"
      >
        {visitors.map((visitor, index) => {
          const point = projectWorldPoint(visitor);
          return (
            <div key={visitor.country}>
              <span
                className="absolute z-10 flex h-3 w-3 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                style={{ left: `${(point.x / 200) * 100}%`, top: `${point.y}%` }}
              >
                <motion.span
                  className="absolute h-3 w-3 rounded-full border border-blue-400/70 bg-blue-400/20"
                  initial={false}
                  animate={active ? { scale: [0.9, 2.35], opacity: [0.6, 0] } : { scale: 1 }}
                  transition={{
                    duration: 2.4,
                    delay: index * 0.18,
                    repeat: active ? Infinity : 0,
                    ease: "easeOut",
                  }}
                />
                <span className="relative h-2 w-2 rounded-full border border-white bg-blue-600 shadow-[0_1px_4px_rgba(37,99,235,.45)]" />
              </span>
              <span
                className="absolute z-20 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-neutral-200/90 bg-white/95 px-2 py-1 text-[11px] font-medium leading-none text-neutral-700 shadow-[0_4px_12px_-9px_rgba(15,23,42,.45)]"
                style={{ left: `${visitor.labelX}%`, top: `${visitor.labelY}%` }}
              >
                {visitor.country}
              </span>
            </div>
          );
        })}

        <span
          className="absolute z-10 flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-blue-200 bg-white text-blue-600 shadow-[0_4px_14px_-8px_rgba(37,99,235,.6)]"
          style={{ left: `${(nodePoint.x / 200) * 100}%`, top: `${nodePoint.y}%` }}
        >
          <TrailMark size={15} />
        </span>
        <span
          className="absolute z-20 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-blue-100 bg-white/95 px-2 py-1 text-[11px] font-semibold leading-none text-blue-700 shadow-[0_4px_12px_-9px_rgba(15,23,42,.45)]"
          style={{ left: "30%", top: "19%" }}
        >
          Revtrail node
        </span>
      </WorldMap>

      <div className="absolute bottom-[4%] left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border border-neutral-200 bg-white/95 px-3 py-2 text-[12px] font-semibold text-neutral-800 shadow-[0_5px_16px_-12px_rgba(15,23,42,.48)]">
        <span className="relative flex h-2 w-2 items-center justify-center">
          <motion.i
            className="absolute h-2 w-2 rounded-full bg-blue-500/35"
            initial={false}
            animate={active ? { scale: [1, 2.4], opacity: [0.6, 0] } : { scale: 1 }}
            transition={{ duration: 1.9, repeat: active ? Infinity : 0, ease: "easeOut" }}
          />
          <i className="relative h-1.5 w-1.5 rounded-full bg-blue-600" />
        </span>
        12 online now
      </div>
    </VisualRoot>
  );
}
