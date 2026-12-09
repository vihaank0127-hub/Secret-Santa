"use client";

import { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useTilt } from "@/lib/hooks";

/**
 * The hero's signature object: a wax-seal medallion with engraved, slowly
 * turning lettering, plus two sealed envelopes drifting in front of it.
 * Replaces the gift box — quieter, more premium, and it says "secret".
 */

const RING_TEXT = "✦ SECRET SANTA ✦ A LITTLE MYSTERY ✦ A LOT OF MAGIC ";

export function HeroSeal({ compact = false }: { compact?: boolean }) {
  const reduce = useReducedMotion();
  // Unique per instance — the seal renders twice (phone stand-in + full composition).
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const pathId = `seal-ring-${uid}`;
  const inkId = `seal-ink-${uid}`;
  const size = compact ? "h-32 w-32" : "h-64 w-64 sm:h-80 sm:w-80 lg:h-[23rem] lg:w-[23rem]";

  return (
    <div className={`relative ${size}`}>
      {/* glow — champagne with a Christmas-red bloom at the base */}
      <span className="absolute inset-[-18%] rounded-full bg-[radial-gradient(circle,rgba(216,184,120,0.3),rgba(23,96,63,0.16)_46%,transparent_70%)] blur-xl" />
      <span className="absolute inset-x-[8%] bottom-[-14%] h-[46%] rounded-full bg-[radial-gradient(circle,rgba(210,38,48,0.34),transparent_70%)] blur-2xl" />

      {/* engraved, turning lettering */}
      <svg
        viewBox="0 0 400 400"
        className="absolute inset-0 h-full w-full"
        style={{ animation: reduce ? undefined : "ring-spin 64s linear infinite" }}
        aria-hidden
      >
        <defs>
          <path id={pathId} d="M200,200 m-158,0 a158,158 0 1,1 316,0 a158,158 0 1,1 -316,0" />
          <linearGradient id={inkId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f3e4c3" />
            <stop offset="52%" stopColor="#d8b878" />
            <stop offset="100%" stopColor="#b98f42" />
          </linearGradient>
        </defs>
        <text
          fill={`url(#${inkId})`}
          style={{ fontSize: 21, letterSpacing: "5.5px", fontFamily: "Jost, sans-serif", fontWeight: 500 }}
          opacity="0.92"
        >
          <textPath href={`#${pathId}`} startOffset="0%">
            {RING_TEXT}
          </textPath>
        </text>
      </svg>

      {/* dashed inner ring, counter-rotating */}
      <svg
        viewBox="0 0 400 400"
        className="absolute inset-0 h-full w-full"
        style={{ animation: reduce ? undefined : "ring-spin 96s linear infinite reverse" }}
        aria-hidden
      >
        <circle cx="200" cy="200" r="128" fill="none" stroke="#d8b878" strokeOpacity="0.4" strokeWidth="1" strokeDasharray="1.5 9" />
        <circle cx="200" cy="200" r="118" fill="none" stroke="#e7cf9c" strokeOpacity="0.22" strokeWidth="0.75" />
      </svg>

      {/* disc */}
      <span className="absolute inset-[16%] rounded-full border border-gold-400/45 bg-[radial-gradient(circle_at_32%_26%,#1c6f4a,#0a2317_56%,#04100a)] shadow-[0_28px_70px_-30px_rgba(0,0,0,0.95),0_0_60px_-16px_rgba(216,184,120,0.5),inset_0_1px_0_rgba(255,255,255,0.14)]" />

      {/* monogram */}
      <span className="absolute inset-0 flex flex-col items-center justify-center gap-1">
        <span className={`display gold-text ${compact ? "text-3xl" : "text-6xl sm:text-7xl lg:text-8xl"} leading-none`}>SS</span>
        <span
          className={`${compact ? "text-[0.42rem] tracking-[0.24em]" : "text-[0.5rem] tracking-[0.42em] sm:text-[0.58rem]"} uppercase text-gold-200/70`}
        >
          {compact ? "Est. tonight" : "Christmas"}
        </span>
      </span>
    </div>
  );
}

function MiniEnvelope({
  className,
  rotate,
  duration,
  delay,
  reduce,
}: {
  className: string;
  rotate: number;
  duration: number;
  delay: number;
  reduce: boolean;
}) {
  return (
    <motion.div
      className={`absolute ${className}`}
      style={{ "--bob-rot": "0deg" } as React.CSSProperties}
      initial={{ opacity: 0, y: 26 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1, delay: 0.5 + delay, ease: [0.22, 1, 0.36, 1] }}
    >
      <div
        className="relative h-24 w-32 sm:h-28 sm:w-40"
        style={{ animation: reduce ? undefined : `bob ${duration}s ease-in-out ${delay}s infinite`, rotate: `${rotate}deg` }}
      >
        <div className="absolute inset-0 rounded-[14px] border border-gold-400/45 bg-[linear-gradient(155deg,#17603f,#061710_68%,#0b3324)] shadow-[0_26px_50px_-26px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.1)]" />
        <div
          className="absolute inset-x-0 top-0 h-[58%] rounded-t-[14px] border-b border-gold-400/25 bg-[linear-gradient(165deg,#1c6b49,#0a2317)]"
          style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)" }}
        />
        <span className="absolute left-1/2 top-[46%] h-7 w-7 -translate-x-1/2 rounded-full border border-holly-700/80 bg-[radial-gradient(circle_at_32%_28%,#e2483d,#c1272d_52%,#6d1216)] shadow-[0_0_18px_-4px_rgba(210,38,48,0.95)]" />
        <span className="absolute inset-x-6 bottom-3 h-px bg-[linear-gradient(90deg,transparent,rgba(231,207,156,0.45),transparent)]" />
      </div>
    </motion.div>
  );
}

export function HeroVisual() {
  const reduce = useReducedMotion();
  const { ref, tilt, onMove, onLeave } = useTilt(!reduce, 7);

  const sparks: { pos: React.CSSProperties; size: number; delay: number }[] = [
    { pos: { top: "8%", left: "18%" }, size: 5, delay: 0 },
    { pos: { top: "22%", right: "12%" }, size: 4, delay: 1.1 },
    { pos: { bottom: "16%", left: "10%" }, size: 6, delay: 0.6 },
    { pos: { bottom: "26%", right: "20%" }, size: 3, delay: 1.7 },
    { pos: { top: "48%", left: "4%" }, size: 4, delay: 2.2 },
  ];

  return (
    <div className="perspective-1200 relative hidden h-[26rem] w-full items-center justify-center sm:flex lg:h-[34rem]">
      <motion.div
        ref={ref}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        className="relative flex h-full w-full items-center justify-center"
        animate={reduce ? {} : { rotateX: tilt.x, rotateY: tilt.y }}
        transition={{ type: "spring", stiffness: 120, damping: 20 }}
        style={{ transformStyle: "preserve-3d" }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.88 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        >
          <HeroSeal />
        </motion.div>

        <MiniEnvelope className="right-[4%] top-[10%] lg:right-[2%]" rotate={-9} duration={7.5} delay={0} reduce={Boolean(reduce)} />
        <MiniEnvelope className="bottom-[8%] left-[2%] lg:left-0" rotate={8} duration={9} delay={0.8} reduce={Boolean(reduce)} />

        {sparks.map((spark, index) => (
          <span
            key={index}
            className="absolute rounded-full bg-gold-200"
            style={{
              ...spark.pos,
              width: spark.size,
              height: spark.size,
              boxShadow: "0 0 12px 3px rgba(226,190,120,0.6)",
              animation: reduce ? undefined : `twinkle ${3.4 + index * 0.6}s ease-in-out ${index * 0.5}s infinite`,
            }}
          />
        ))}
      </motion.div>
    </div>
  );
}
