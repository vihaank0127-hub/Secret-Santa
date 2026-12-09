"use client";

import { motion, useReducedMotion } from "framer-motion";

const COLOURS = ["#e7cf9c", "#e0342c", "#3f8c63", "#f3e4c3", "#c1272d", "#d8b878"];

/** A slim strand of warm Christmas lights — the brand's quiet signature. */
export function LightStrand({ count = 26, className = "" }: { count?: number; className?: string }) {
  const reduce = useReducedMotion();

  return (
    <div aria-hidden className={`pointer-events-none flex w-full items-start justify-between ${className}`}>
      {Array.from({ length: count }).map((_, index) => {
        const colour = COLOURS[index % COLOURS.length];
        return (
          <span key={index} className="relative flex flex-col items-center">
            <span className="h-2 w-px bg-gradient-to-b from-transparent to-ivory-500/30 sm:h-3" />
            <motion.span
              className="block h-1.5 w-1.5 rounded-full sm:h-2 sm:w-2"
              style={{
                background: colour,
                boxShadow: `0 0 10px 2px ${colour}66, 0 0 22px 4px ${colour}33`,
              }}
              animate={reduce ? undefined : { opacity: [0.35, 1, 0.35], scale: [0.86, 1.1, 0.86] }}
              transition={{
                duration: 2.6 + (index % 5) * 0.55,
                repeat: Infinity,
                delay: (index % 7) * 0.24,
                ease: "easeInOut",
              }}
            />
          </span>
        );
      })}
    </div>
  );
}
