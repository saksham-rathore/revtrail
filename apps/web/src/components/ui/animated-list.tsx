"use client";

import { AnimatePresence, type MotionProps, motion, useReducedMotion } from "motion/react";
import React, { type ComponentPropsWithoutRef, useEffect, useMemo, useState } from "react";

import { cn } from "@/lib/utils";

export function AnimatedListItem({
  children,
  animateOnMount = false,
}: {
  children: React.ReactNode;
  animateOnMount?: boolean;
}) {
  const animations: MotionProps = {
    initial: animateOnMount ? { scale: 0, opacity: 0 } : false,
    animate: { scale: 1, opacity: 1, originY: 0 },
    exit: { scale: 0, opacity: 0 },
    transition: { type: "spring", stiffness: 350, damping: 40 },
  };

  return (
    <motion.div {...animations} layout className="mx-auto w-full">
      {children}
    </motion.div>
  );
}

export interface AnimatedListProps extends ComponentPropsWithoutRef<"div"> {
  children: React.ReactNode;
  delay?: number;
  loop?: boolean;
  loopPause?: number;
  paused?: boolean;
}

export const AnimatedList = React.memo(
  ({
    children,
    className,
    delay = 1000,
    loop = false,
    loopPause = 2800,
    paused = false,
    ...props
  }: AnimatedListProps) => {
    const [index, setIndex] = useState(0);
    const [hydrated, setHydrated] = useState(false);
    const reducedMotion = useReducedMotion();
    const childrenArray = useMemo(() => React.Children.toArray(children), [children]);

    useEffect(() => {
      setHydrated(true);
    }, []);

    useEffect(() => {
      let timeout: ReturnType<typeof setTimeout> | null = null;

      if (paused || reducedMotion === true || childrenArray.length < 2) {
        return;
      }

      if (index < childrenArray.length - 1) {
        timeout = setTimeout(() => {
          setIndex((prevIndex) => Math.min(prevIndex + 1, childrenArray.length - 1));
        }, delay);
      } else if (loop) {
        timeout = setTimeout(() => setIndex(0), loopPause);
      }

      return () => {
        if (timeout !== null) {
          clearTimeout(timeout);
        }
      };
    }, [index, delay, loop, loopPause, paused, reducedMotion, childrenArray.length]);

    const itemsToShow = useMemo(() => {
      return childrenArray.slice(0, index + 1);
    }, [childrenArray, index]);
    const visibleItems = hydrated && reducedMotion === true ? childrenArray : itemsToShow;

    return (
      <div className={cn(`flex flex-col items-center gap-4`, className)} {...props}>
        <AnimatePresence>
          {visibleItems.map((item, itemIndex) => (
            <AnimatedListItem
              key={(item as React.ReactElement).key}
              animateOnMount={
                hydrated &&
                reducedMotion !== true &&
                itemIndex > 0 &&
                itemIndex === visibleItems.length - 1
              }
            >
              {item}
            </AnimatedListItem>
          ))}
        </AnimatePresence>
      </div>
    );
  },
);

AnimatedList.displayName = "AnimatedList";
