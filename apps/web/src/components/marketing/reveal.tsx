"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { useHydratedReducedMotion } from "@/components/marketing/use-hydrated-reduced-motion";

export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduceMotion = useHydratedReducedMotion();

  return (
    <motion.div
      className={`mk-reveal ${className ?? ""}`}
      initial={reduceMotion ? false : { opacity: 0.01, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: reduceMotion ? 0 : 0.36, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
