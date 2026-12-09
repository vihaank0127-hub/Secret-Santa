"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Lock, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "./ui/Button";
import { GoldenBurst } from "./fx/GoldenBurst";

export type RevealState = "sealed" | "opening" | "revealed";

/**
 * The golden envelope.
 *
 * stage 0 — sealed, wax seal intact
 * stage 1 — seal breaks
 * stage 2 — flap swings open in 3D
 * stage 3 — the letter rises and the name appears
 */
export function RevealEnvelope({
  state,
  recipientName,
  busy = false,
  error = null,
  waiting = false,
  onOpen,
  onReplay,
}: {
  state: RevealState;
  recipientName: string | null;
  busy?: boolean;
  error?: string | null;
  /** The draw has happened but the guest hasn't opened the envelope yet. */
  waiting?: boolean;
  onOpen: () => void;
  onReplay?: () => void;
}) {
  const reduce = useReducedMotion();
  const [stage, setStage] = useState(0);
  const [burst, setBurst] = useState(0);

  useEffect(() => {
    if (reduce) {
      if (state === "revealed") {
        setStage(3);
        setBurst((b) => b + 1);
      } else if (state === "opening") setStage(2);
      else setStage(0);
      return;
    }

    if (state === "sealed") {
      setStage(0);
      return;
    }

    if (state === "opening") {
      setStage(1);
      const t1 = setTimeout(() => setStage(2), 760);
      return () => clearTimeout(t1);
    }

    // revealed
    setStage(2);
    const t2 = setTimeout(() => {
      setStage(3);
      setBurst((b) => b + 1);
    }, 520);
    return () => clearTimeout(t2);
  }, [state, reduce]);

  const flapOpen = stage >= 2;
  const letterOut = stage >= 3;

  return (
    <div className="flex flex-col items-center">
      <div className="perspective-1200 relative w-full max-w-[21rem] sm:max-w-[26rem]">
        {/* ambient glow behind the envelope */}
        <motion.div
          aria-hidden
          className="absolute inset-x-4 top-6 bottom-0 rounded-[32px] bg-[radial-gradient(60%_60%_at_50%_40%,rgba(216,184,120,0.42),transparent_70%)] blur-2xl"
          animate={{ opacity: flapOpen ? 1 : 0.32, scale: flapOpen ? 1.08 : 1 }}
          transition={{ duration: 0.9 }}
        />

        <motion.div
          className="preserve-3d relative h-[16.5rem] w-full sm:h-[19.5rem] lg:h-[21rem]"
          animate={reduce ? {} : { rotateX: flapOpen ? 4 : 8, rotateY: flapOpen ? 0 : -3 }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* ---------------- envelope back ---------------- */}
          <div className="absolute inset-x-0 bottom-0 top-8 rounded-[20px] border border-gold-400/30 bg-[linear-gradient(165deg,#12412d,#050f0a_60%,#0a2a1c)] shadow-[0_50px_90px_-45px_rgba(0,0,0,1)]" />

          {/* ---------------- letter ---------------- */}
          <motion.div
            className="absolute inset-x-3 bottom-3 top-10 z-20 origin-bottom overflow-hidden rounded-[16px] border border-gold-300/45 bg-[linear-gradient(170deg,#fdf8ec,#f1e6cd_52%,#e6d6b3)] shadow-[0_24px_50px_-24px_rgba(0,0,0,0.8)]"
            animate={
              reduce
                ? { y: letterOut ? "-58%" : 0 }
                : { y: letterOut ? "-58%" : 0, rotate: letterOut ? -0.6 : 0, scale: letterOut ? 1.015 : 1 }
            }
            transition={{ duration: reduce ? 0.2 : 1.15, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex h-full flex-col items-center justify-center px-4 text-center sm:px-5">
              <span className="mb-2 h-px w-14 bg-[linear-gradient(90deg,transparent,#b98f42,transparent)] sm:w-16" />
              <p className="text-[0.5rem] uppercase tracking-[0.2em] text-holly-600 sm:text-[0.62rem] sm:tracking-[0.3em]">
                Your Secret Santa gift is for
              </p>

              <div className="relative mt-3 flex min-h-[3.6rem] items-center justify-center sm:min-h-[4.4rem]">
                <AnimatePresence mode="wait">
                  {letterOut && recipientName ? (
                    <motion.span
                      key="name"
                      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16, filter: "blur(10px)", scale: 0.94 }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)", scale: 1 }}
                      transition={{ duration: reduce ? 0.15 : 0.85, ease: [0.22, 1, 0.36, 1] }}
                      className="display relative px-1 text-[1.85rem] leading-tight break-words sm:text-4xl lg:text-5xl"
                      style={{
                        color: "#0d3324",
                        textShadow: "0 0 26px rgba(196,154,79,0.45)",
                      }}
                    >
                      {recipientName}
                    </motion.span>
                  ) : (
                    <motion.span
                      key="hidden"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex items-center gap-2 text-[0.62rem] uppercase tracking-[0.28em] text-pine-700/60"
                    >
                      <Lock className="h-3 w-3" aria-hidden /> Sealed
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              {letterOut ? (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: reduce ? 0 : 0.5, duration: 0.6 }}
                  className="mt-2 max-w-[13rem] text-[0.66rem] leading-relaxed text-pine-700/80 sm:max-w-[16rem] sm:text-[0.72rem]"
                >
                  Keep it secret. Choose something they'll love, then hand it over in person.
                </motion.p>
              ) : null}

              <span className="mt-4 h-px w-24 bg-[linear-gradient(90deg,transparent,#b98f42,transparent)]" />
            </div>
          </motion.div>

          {/* ---------------- front pocket ---------------- */}
          <div
            className="absolute inset-x-0 bottom-0 top-16 z-30 rounded-b-[20px] border border-gold-400/35 bg-[linear-gradient(150deg,#145036,#071a11_58%,#0c3626)]"
            style={{ clipPath: "polygon(0 22%, 50% 62%, 100% 22%, 100% 100%, 0 100%)" }}
          >
            <span className="absolute inset-x-8 bottom-6 h-px bg-[linear-gradient(90deg,transparent,rgba(231,207,156,0.4),transparent)]" />
            <span className="absolute bottom-3 left-1/2 -translate-x-1/2 text-[0.42rem] uppercase tracking-[0.26em] text-gold-200/45 sm:text-[0.5rem] sm:tracking-[0.4em]">
              Secret Santa
            </span>
          </div>

          {/* ---------------- flap ---------------- */}
          <motion.div
            className="absolute inset-x-0 top-8 z-40 h-[8.4rem] origin-top sm:h-[9.8rem] lg:h-[10.5rem]"
            style={{ transformStyle: "preserve-3d", zIndex: flapOpen ? 10 : 40 }}
            animate={reduce ? { rotateX: flapOpen ? -178 : 0 } : { rotateX: flapOpen ? -176 : 0 }}
            transition={{ duration: reduce ? 0.2 : 1.05, ease: [0.5, 0, 0.2, 1], delay: reduce ? 0 : stage === 2 ? 0.05 : 0 }}
          >
            <div
              className="h-full w-full rounded-t-[20px] border border-gold-400/40 bg-[linear-gradient(165deg,#1a5c3e,#0a2317_72%)] backface-hidden"
              style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)" }}
            />
            <div
              className="absolute inset-0 h-full w-full rounded-t-[20px] bg-[linear-gradient(165deg,#0b3324,#061710)] backface-hidden"
              style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)", transform: "rotateX(180deg) translateZ(-1px)" }}
            />
          </motion.div>

          {/* ---------------- wax seal ---------------- */}
          <motion.div
            className="absolute left-1/2 top-[9.1rem] z-50 h-14 w-14 -translate-x-1/2 sm:top-[11rem] sm:h-16 sm:w-16"
            animate={
              reduce
                ? { opacity: stage >= 1 ? 0 : 1, scale: stage >= 1 ? 0.6 : 1 }
                : stage >= 1
                  ? { opacity: 0, scale: 1.5, rotate: 24, y: 12 }
                  : { opacity: 1, scale: 1, rotate: 0, y: 0 }
            }
            transition={{ duration: reduce ? 0.15 : 0.62, ease: [0.36, 0, 0.66, -0.56] }}
          >
            <div className="relative h-full w-full rounded-full border border-holly-700/80 bg-[radial-gradient(circle_at_32%_28%,#e2483d,#c1272d_48%,#6d1216)] shadow-[0_10px_24px_-8px_rgba(0,0,0,0.9),0_0_28px_-6px_rgba(210,38,48,0.75)]">
              <span className="absolute inset-[5px] rounded-full border border-gold-300/35" />
              <span className="display absolute inset-0 flex items-center justify-center text-lg text-gold-200/90">
                SS
              </span>
              {stage >= 1 ? (
                <span className="absolute inset-0 rounded-full bg-[linear-gradient(115deg,transparent_44%,rgba(255,240,214,0.85)_50%,transparent_56%)]" />
              ) : null}
            </div>
          </motion.div>

          {stage >= 1 ? <GoldenBurst count={20} spread={180} trigger={burst || 1} /> : null}
        </motion.div>
      </div>

      {/* ---------------- controls ---------------- */}
      <div className="mt-7 flex w-full max-w-[21rem] flex-col items-center gap-3 sm:mt-8 sm:max-w-[26rem]">
        <AnimatePresence mode="wait">
          {state !== "revealed" ? (
            <motion.div
              key="cta"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex w-full flex-col items-center gap-3"
            >
              <Button onClick={onOpen} loading={busy} disabled={!waiting || busy} fullWidth className="px-6 py-4">
                <Sparkles className="h-4 w-4" aria-hidden />
                {busy ? "Breaking the seal…" : "Reveal my Secret Santa"}
              </Button>
              {!waiting && !busy ? (
                <p className="text-center text-xs leading-relaxed text-ivory-500">
                  Your mystery is waiting — the organiser hasn't drawn the names yet.
                </p>
              ) : null}
              {waiting && !busy ? (
                <p className="text-center text-xs leading-relaxed text-ivory-300/70">
                  The draw is done. Nobody knows your name but you.
                </p>
              ) : null}
            </motion.div>
          ) : (
            <motion.div
              key="done"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex w-full flex-col items-center gap-3"
            >
              {onReplay ? (
                <Button variant="quiet" onClick={onReplay}>
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Replay the reveal
                </Button>
              ) : null}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {error ? (
            <motion.p
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role="alert"
              className="rounded-full border border-wine-500/40 bg-wine-700/30 px-4 py-2 text-center text-xs text-ivory-100"
            >
              {error}
            </motion.p>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}
