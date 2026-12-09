"use client";

import { useEffect, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";

/** Accessible modal used for confirmations (start the draw, remove a guest). */
export function Dialog({
  open,
  onClose,
  title,
  eyebrow,
  children,
  maxWidth = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  children: ReactNode;
  maxWidth?: string;
}) {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0.1 : 0.3 }}
            onClick={onClose}
            className="absolute inset-0 bg-night-950/80 backdrop-blur-md"
            aria-hidden
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: reduce ? 0 : 34, scale: reduce ? 1 : 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduce ? 0 : 22, scale: reduce ? 1 : 0.97 }}
            transition={{ duration: reduce ? 0.12 : 0.45, ease: [0.22, 1, 0.36, 1] }}
            className={`panel panel-deep relative max-h-[90dvh] w-full overflow-y-auto overflow-x-hidden rounded-b-none p-5 sm:rounded-b-[28px] sm:p-8 ${maxWidth}`}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="absolute right-4 top-4 rounded-full p-2 text-ivory-300/70 transition hover:bg-white/10 hover:text-ivory-50"
            >
              <X className="h-4 w-4" />
            </button>

            {eyebrow ? <p className="eyebrow mb-3">{eyebrow}</p> : null}
            <h2 className="display pr-8 text-[1.6rem] leading-tight text-ivory-50 sm:text-4xl">{title}</h2>
            <div className="mt-4">{children}</div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
