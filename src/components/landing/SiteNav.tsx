"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Gift } from "lucide-react";

export function SiteNav({ onJoin }: { onJoin: () => void }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -28, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      className={`sticky top-0 z-40 transition-all duration-500 ${
        scrolled ? "border-b border-gold-400/15 bg-night-950/72 backdrop-blur-xl" : "border-b border-transparent"
      }`}
    >
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="Secret Santa home">
          <span className="relative flex h-8 w-8 items-center justify-center rounded-full border border-gold-400/45 bg-[radial-gradient(circle_at_32%_28%,#17603f,#050f0a)] transition-shadow duration-500 group-hover:shadow-[0_0_22px_-4px_rgba(216,184,120,0.75)] sm:h-9 sm:w-9">
            <Gift className="h-3.5 w-3.5 text-gold-300 sm:h-4 sm:w-4" aria-hidden />
          </span>
          <span className="display text-base tracking-wide text-ivory-50 sm:text-xl">
            Secret <span className="gold-text">Santa</span>
          </span>
        </Link>

        <div className="flex items-center gap-1.5 sm:gap-3">
          <a
            href="#how-it-works"
            className="hidden text-[0.68rem] uppercase tracking-[0.24em] text-ivory-300/75 transition hover:text-gold-200 md:inline"
          >
            How it works
          </a>
          <button type="button" onClick={onJoin} className="btn btn-quiet px-3.5! py-2! text-[0.6rem] sm:px-5! sm:text-[0.66rem]">
            <span className="sm:hidden">Join</span>
            <span className="hidden sm:inline">Join a group</span>
          </button>
          <Link href="/create" className="btn btn-gold px-3.5! py-2! text-[0.6rem] sm:px-5! sm:text-[0.7rem]">
            <span className="sm:hidden">Create</span>
            <span className="hidden sm:inline">Create a group</span>
          </Link>
        </div>
      </nav>
    </motion.header>
  );
}
