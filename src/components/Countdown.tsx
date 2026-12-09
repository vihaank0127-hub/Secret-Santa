"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { PartyPopper } from "lucide-react";
import { countdownParts, formatEventDate, formatEventTime, formatZoneAbbreviation } from "@/lib/datetime";
import { useNow } from "@/lib/hooks";
import { GoldenBurst } from "./fx/GoldenBurst";

const units = [
  { key: "days", label: "Days" },
  { key: "hours", label: "Hours" },
  { key: "minutes", label: "Minutes" },
  { key: "seconds", label: "Seconds" },
] as const;

function Digits({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const text = String(value).padStart(2, "0");

  return (
    <span className="relative flex h-[1.05em] items-center justify-center overflow-hidden tabular-nums">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={text}
          initial={reduce ? { opacity: 0 } : { y: "62%", opacity: 0, filter: "blur(5px)" }}
          animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
          exit={reduce ? { opacity: 0 } : { y: "-62%", opacity: 0, filter: "blur(5px)" }}
          transition={{ duration: reduce ? 0.1 : 0.44, ease: [0.22, 1, 0.36, 1] }}
          className="display gold-text block"
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function Countdown({
  eventAt,
  timezone,
  compact = false,
}: {
  eventAt: string;
  timezone: string;
  compact?: boolean;
}) {
  const now = useNow(1000);
  const parts = countdownParts(eventAt, now);

  if (parts.finished) {
    return (
      <div className="panel panel-deep relative overflow-hidden p-6 text-center sm:p-9">
        <GoldenBurst count={26} spread={260} trigger={1} />
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-gold-400/40 bg-[radial-gradient(circle,rgba(216,184,120,0.3),transparent_70%)]">
            <PartyPopper className="h-6 w-6 text-gold-300" aria-hidden />
          </span>
          <p className="eyebrow mb-3">It's time</p>
          <h3 className="display text-[1.7rem] leading-tight text-ivory-50 sm:text-4xl">Merry Christmas — open your gifts</h3>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ivory-300/80">
            The moment has arrived. Hand over what you've chosen, keep a straight face, and enjoy the reveal in person.
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div>
      <div
        className="grid grid-cols-4 gap-1.5 sm:gap-3"
        role="timer"
        aria-live="off"
        aria-label="Countdown to the gift exchange"
      >
        {units.map((unit, index) => (
          <motion.div
            key={unit.key}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: index * 0.07, ease: [0.22, 1, 0.36, 1] }}
            className="panel panel-deep panel-hover group relative overflow-hidden px-0.5 py-2.5 text-center sm:px-3 sm:py-5"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-6 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(231,207,156,0.85),transparent)]"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute -top-10 left-1/2 h-20 w-20 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(216,184,120,0.28),transparent_70%)] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            />
            <span className={`display block leading-none ${compact ? "text-[1.35rem] sm:text-3xl" : "text-[1.6rem] sm:text-3xl lg:text-5xl"}`}>
              <Digits value={parts[unit.key]} />
            </span>
            <span className="mt-1.5 block text-[0.44rem] uppercase tracking-[0.12em] text-ivory-300/65 sm:mt-2 sm:text-[0.6rem] sm:tracking-[0.26em]">
              {unit.label}
            </span>
          </motion.div>
        ))}
      </div>

      <p className="mt-3.5 text-center text-[0.7rem] leading-relaxed tracking-wide text-ivory-300/70 sm:mt-4 sm:text-sm">
        <span className="text-gold-200/90">
          {formatEventDate(eventAt, timezone)} · {formatEventTime(eventAt, timezone)}
        </span>{" "}
        <span className="text-ivory-500">({formatZoneAbbreviation(eventAt, timezone)})</span>
      </p>
    </div>
  );
}
