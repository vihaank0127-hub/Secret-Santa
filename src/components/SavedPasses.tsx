"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Copy, Crown, Trash2, User } from "lucide-react";
import { absoluteUrl } from "@/lib/api-client";
import { useCopy, useLocalPasses } from "@/lib/hooks";

/**
 * "Your passes on this device" — a convenience list built from localStorage.
 * The private links themselves are the real credentials; this only saves guests
 * hunting through their chat history.
 */
export function SavedPasses() {
  const { passes, clearPasses } = useLocalPasses();
  const { copy, copied } = useCopy(1400);

  if (passes.length === 0) return null;

  return (
    <section className="mx-auto max-w-6xl px-4 pb-4 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="panel p-5 sm:p-7"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow mb-1.5">On this device</p>
            <h2 className="display text-2xl text-ivory-50">Your passes</h2>
          </div>
          <button type="button" onClick={clearPasses} className="btn btn-quiet py-2! text-[0.62rem]">
            <Trash2 className="h-3.5 w-3.5" aria-hidden /> Clear
          </button>
        </div>

        <ul className="grid gap-3 sm:grid-cols-2">
          <AnimatePresence initial={false}>
            {passes.map((pass) => (
              <motion.li
                key={pass.token}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                className="flex items-center gap-3 rounded-2xl border border-gold-400/18 bg-night-900/50 px-4 py-3"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gold-400/35 bg-pine-700/60">
                  {pass.kind === "organiser" ? (
                    <Crown className="h-3.5 w-3.5 text-gold-300" aria-hidden />
                  ) : (
                    <User className="h-3.5 w-3.5 text-gold-300" aria-hidden />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-ivory-50">{pass.title}</span>
                  <span className="block text-[0.6rem] uppercase tracking-[0.24em] text-ivory-500">
                    {pass.kind === "organiser" ? "Organiser" : "Participant"}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => void copy(absoluteUrl(pass.href))}
                  aria-label={`Copy link for ${pass.title}`}
                  className="rounded-full p-2 text-ivory-300/70 transition hover:bg-white/10 hover:text-gold-200"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <Link
                  href={pass.href}
                  aria-label={`Open ${pass.title}`}
                  className="rounded-full p-2 text-ivory-300/70 transition hover:bg-white/10 hover:text-gold-200"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>

        {copied ? <p className="mt-3 text-xs text-gold-200">Link copied to your clipboard.</p> : null}
      </motion.div>
    </section>
  );
}
