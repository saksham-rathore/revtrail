"use client";

import { motion, useScroll, useTransform } from "motion/react";
import Link from "next/link";
import { OverviewMock } from "@/components/marketing/mocks/overview-mock";
import { useHydratedReducedMotion } from "@/components/marketing/use-hydrated-reduced-motion";

export function DashboardPerspective() {
  const reduceMotion = useHydratedReducedMotion();
  const { scrollYProgress } = useScroll();
  const rotateX = useTransform(scrollYProgress, [0, 0.12], [7, 0]);
  const rotateY = useTransform(scrollYProgress, [0, 0.12], [-1.4, 0]);
  const translateY = useTransform(scrollYProgress, [0, 0.12], [14, 0]);

  return (
    <section
      className="mk-dashboard-perspective mk-wrap"
      aria-label="Revtrail analytics dashboard preview"
    >
      <div className="mk-dashboard-glow" aria-hidden="true" />
      <motion.div
        className="mk-dashboard-screen"
        style={
          reduceMotion
            ? { rotateX: 0, rotateY: 0, y: 0 }
            : { rotateX, rotateY, y: translateY, transformPerspective: 1800 }
        }
      >
        <OverviewMock />
      </motion.div>
      <div className="mk-dashboard-caption">
        <span className="mk-dashboard-status">
          <i /> Sample dashboard
        </span>
        <Link href="/demo">
          Open the live demo <ArrowIcon />
        </Link>
      </div>
    </section>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3.25 8h9.5M8.5 3.75 12.75 8 8.5 12.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
