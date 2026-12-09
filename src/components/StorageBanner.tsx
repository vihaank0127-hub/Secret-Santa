"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Database, X } from "lucide-react";
import { api } from "@/lib/api-client";
import type { StorageInfo } from "@/lib/types";

/**
 * Honest storage status.
 *
 * Until the Vercel Postgres database is connected the app runs on an ephemeral
 * in-memory driver, and visitors are told so plainly — nothing here pretends
 * data is permanently saved.
 */
export function StorageBanner() {
  const [info, setInfo] = useState<StorageInfo | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let alive = true;
    api
      .health()
      .then((data) => {
        if (alive) setInfo(data.storage);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  if (!info || info.persistent || dismissed) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -18 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -18 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-40"
      >
        <div className="border-b border-gold-400/20 bg-[linear-gradient(90deg,rgba(110,27,42,0.34),rgba(13,51,36,0.5),rgba(110,27,42,0.34))] backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-start gap-3 px-4 py-2.5 sm:items-center sm:px-6">
            <Database className="mt-0.5 h-4 w-4 shrink-0 text-gold-300 sm:mt-0" aria-hidden />
            <p className="text-[0.72rem] leading-relaxed tracking-wide text-ivory-300/90 sm:text-xs">
              <span className="font-medium text-gold-200">Storage not connected yet.</span>{" "}
              {info.notice} See <span className="font-mono text-gold-200">docs/DATABASE_INTEGRATION.md</span>.
            </p>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Dismiss storage notice"
              className="ml-auto shrink-0 rounded-full p-1 text-ivory-300/70 transition hover:bg-white/10 hover:text-ivory-50"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
