"use client";

import { motion, useReducedMotion } from "motion/react";
import { type ReactNode, useId } from "react";
import { cn } from "@/lib/utils";

export type WorldMapPoint = { lat: number; lng: number; label?: string };
export type WorldMapConnection = { start: WorldMapPoint; end: WorldMapPoint };

export function projectWorldPoint({ lat, lng }: WorldMapPoint) {
  return {
    x: ((lng + 180) / 360) * 200,
    y: ((90 - lat) / 180) * 100,
  };
}

function createCurvedPath(start: WorldMapPoint, end: WorldMapPoint, index: number) {
  const from = projectWorldPoint(start);
  const to = projectWorldPoint(end);
  const midX = (from.x + to.x) / 2;
  const midY = Math.max(5, Math.min(from.y, to.y) - 12 - (index % 3) * 2);
  return `M ${from.x} ${from.y} Q ${midX} ${midY} ${to.x} ${to.y}`;
}

export default function WorldMap({
  dots = [],
  lineColor = "#3b82f6",
  className,
  children,
  active = true,
}: {
  dots?: WorldMapConnection[];
  lineColor?: string;
  className?: string;
  children?: ReactNode;
  active?: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const gradientId = useId().replaceAll(":", "");
  const animate = active && reducedMotion !== true;

  return (
    <div className={cn("relative aspect-[2/1] w-full", className)}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 select-none opacity-75"
        style={{
          backgroundImage: "url('/world-map-dots.svg')",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
          backgroundSize: "100% 100%",
        }}
      />
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        viewBox="0 0 200 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={lineColor} stopOpacity=".05" />
            <stop offset="45%" stopColor={lineColor} stopOpacity=".8" />
            <stop offset="100%" stopColor={lineColor} stopOpacity=".14" />
          </linearGradient>
        </defs>
        {dots.map((dot, index) => (
          <motion.path
            key={`${dot.start.label ?? `${dot.start.lat},${dot.start.lng}`}-${dot.end.label ?? `${dot.end.lat},${dot.end.lng}`}`}
            d={createCurvedPath(dot.start, dot.end, index)}
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth="0.6"
            strokeLinecap="round"
            strokeDasharray="1.5 1.7"
            initial={false}
            animate={
              animate
                ? { pathLength: [0.08, 1], opacity: [0.16, 0.88, 0.38] }
                : { pathLength: 1, opacity: 0.42 }
            }
            transition={{
              duration: 3.2,
              delay: index * 0.16,
              repeat: animate ? Infinity : 0,
              ease: "easeInOut",
            }}
          />
        ))}
      </svg>
      {children ? <div className="pointer-events-none absolute inset-0">{children}</div> : null}
    </div>
  );
}
