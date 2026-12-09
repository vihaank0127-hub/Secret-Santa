"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Shuffle } from "lucide-react";
import { Button } from "./ui/Button";
import { GoldenBurst } from "./fx/GoldenBurst";

type Phase = "shuffling" | "sealed" | "done";

/**
 * The draw animation.
 *
 * It shuffles the *names* (in a random order produced on the server) and then
 * seals them face-down. No pairing is ever shown here — the organiser genuinely
 * cannot see who drew whom.
 */
export function DrawSequence({
  open,
  names,
  onComplete,
}: {
  open: boolean;
  names: string[];
  onComplete: () => void;
}) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("shuffling");

  const visible = useMemo(() => names.slice(0, 9), [names]);
  const hiddenCount = Math.max(0, names.length - visible.length);

  useEffect(() => {
    if (!open) {
      setPhase("shuffling");
      return;
    }
    if (reduce) {
      setPhase("done");
      return;
    }
    const t1 = setTimeout(() => setPhase("sealed"), 2400);
    const t2 = setTimeout(() => setPhase("done"), 3300);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [open, reduce]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-night-950/92 px-4 backdrop-blur-xl"
          role="dialog"
          aria-modal="true"
          aria-label="Secret Santa draw"
        >
          <motion.div
            aria-hidden
            className="absolute h-[28rem] w-[28rem] rounded-full bg-[radial-gradient(circle,rgba(216,184,120,0.24),transparent_66%)] blur-3xl"
            animate={{ scale: phase === "done" ? [1, 1.16, 1.04] : [1, 1.05, 1], opacity: phase === "done" ? 1 : 0.6 }}
            transition={{ duration: 2.4, repeat: phase === "done" ? 0 : Infinity }}
          />

          <div className="relative w-full max-w-3xl text-center">
            <p className="eyebrow mb-4">
              {phase === "done" ? "Draw complete" : "Shuffling the names"}
            </p>

            {/* card deck */}
            <div className="perspective-1200 relative mx-auto flex h-64 w-full max-w-xl items-center justify-center sm:h-72">
              {phase !== "done" ? (
                visible.map((name, index) => {
                  const offset = index - (visible.length - 1) / 2;
                  const shuffled = phase === "shuffling";
                  return (
                    <motion.div
                      key={`${name}-${index}`}
                      className="preserve-3d absolute h-40 w-28 sm:h-48 sm:w-34"
                      style={{ width: "7.5rem" }}
                      initial={{
                        opacity: 0,
                        x: offset * 220,
                        y: -140,
                        rotateZ: offset * 26,
                        rotateY: 0,
                        scale: 0.7,
                      }}
                      animate={
                        shuffled
                          ? {
                              opacity: 1,
                              x: [offset * 200, offset * 26, offset * 150, offset * 8],
                              y: [-120, 40, -60, offset * 6],
                              rotateZ: [offset * 30, -14, offset * 18, offset * 2],
                              rotateY: [0, 180, 0, 180],
                              scale: [0.75, 1, 0.94, 1],
                            }
                          : {
                              opacity: 1,
                              x: 0,
                              y: index * -1.4,
                              rotateZ: 0,
                              rotateY: 180,
                              scale: 1,
                            }
                      }
                      transition={{
                        duration: shuffled ? 2.4 : 0.7,
                        ease: shuffled ? [0.32, 0.14, 0.24, 1] : [0.22, 1, 0.36, 1],
                        delay: shuffled ? index * 0.045 : index * 0.02,
                      }}
                    >
                      {/* face */}
                      <div className="panel absolute inset-0 flex items-center justify-center rounded-2xl px-2 backface-hidden">
                        <span className="display text-center text-base leading-tight text-ivory-50 sm:text-lg">
                          {name}
                        </span>
                      </div>
                      {/* back — every third card is Christmas red */}
                      <div
                        className={`backface-hidden absolute inset-0 flex items-center justify-center rounded-2xl border border-gold-400/50 ${
                          index % 3 === 0
                            ? "bg-[linear-gradient(150deg,#b91f27,#5f0f14_68%)]"
                            : "bg-[linear-gradient(150deg,#1a5c3e,#071a11_65%)]"
                        }`}
                        style={{ transform: "rotateY(180deg)" }}
                      >
                        <span className="display text-xl text-gold-300/80">✦</span>
                        <span className="absolute inset-2 rounded-xl border border-gold-300/20" />
                      </div>
                    </motion.div>
                  );
                })
              ) : (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className="panel panel-deep relative w-full max-w-md overflow-hidden p-6 sm:p-8"
                >
                  <GoldenBurst count={40} spread={340} trigger={1} />
                  <span className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-gold-400/45 bg-[radial-gradient(circle,rgba(216,184,120,0.3),transparent_70%)]">
                    <CheckCircle2 className="h-7 w-7 text-gold-300" aria-hidden />
                  </span>
                  <h3 className="display text-[1.7rem] leading-tight text-ivory-50 sm:text-4xl">Everyone has been matched</h3>
                  <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-ivory-300/80">
                    {names.length} names were drawn at random on the server and sealed. Even you can't see the pairs —
                    each guest reveals their own, privately.
                  </p>
                  {hiddenCount > 0 ? (
                    <p className="mt-3 text-[0.68rem] uppercase tracking-[0.24em] text-gold-200/70">
                      {visible.length} shown in the shuffle · {hiddenCount} more matched
                    </p>
                  ) : null}
                </motion.div>
              )}
            </div>

            {phase !== "done" ? (
              <div className="mt-6 flex items-center justify-center gap-2 text-xs uppercase tracking-[0.3em] text-ivory-500">
                <Shuffle className="h-3.5 w-3.5 text-gold-300 animate-pulse" aria-hidden />
                {phase === "shuffling" ? "Drawing at random" : "Sealing the envelopes"}
              </div>
            ) : (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
                <Button onClick={onComplete} className="mt-8">
                  Back to my group
                </Button>
              </motion.div>
            )}
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
