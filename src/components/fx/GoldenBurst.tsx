"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

/**
 * GoldenBurst — a short-lived shower of gold particles used to punctuate the
 * draw completing and the envelope reveal. Renders nothing when the visitor
 * prefers reduced motion.
 */
export function GoldenBurst({
  count = 34,
  spread = 320,
  className = "",
  trigger = 0,
}: {
  count?: number;
  spread?: number;
  className?: string;
  /** Changing this value fires a new burst. */
  trigger?: number;
}) {
  const reduceMotion = useReducedMotion();
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (trigger > 0) setRun(trigger);
  }, [trigger]);

  const particles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const distance = spread * (0.35 + Math.random() * 0.75);
        return {
          id: `${run}-${i}`,
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance * 0.72 - 40,
          size: 3 + Math.random() * 6,
          delay: Math.random() * 0.22,
          duration: 1.2 + Math.random() * 1.1,
          rotate: Math.random() * 360,
        };
      }),
    [count, spread, run],
  );

  if (reduceMotion || run === 0) return null;

  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 flex items-center justify-center ${className}`}>
      {particles.map((particle) => (
        <motion.span
          key={particle.id}
          initial={{ opacity: 0, x: 0, y: 0, scale: 0.2, rotate: 0 }}
          animate={{ opacity: [0, 1, 0], x: particle.x, y: particle.y, scale: [0.3, 1, 0.5], rotate: particle.rotate }}
          transition={{ duration: particle.duration, delay: particle.delay, ease: [0.16, 0.8, 0.3, 1] }}
          className="absolute rounded-full"
          style={{
            width: particle.size,
            height: particle.size,
            background: "radial-gradient(circle at 30% 30%, #fff6dd, #d8b878 55%, rgba(196,154,79,0) 78%)",
            boxShadow: "0 0 12px rgba(226,190,120,0.75)",
          }}
        />
      ))}
    </div>
  );
}
