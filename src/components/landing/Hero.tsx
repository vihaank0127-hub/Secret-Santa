"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, EyeOff, Gift, Snowflake, Users } from "lucide-react";
import { HeroSeal, HeroVisual } from "@/components/landing/HeroVisual";
import { LightStrand } from "@/components/LightStrand";

const words = ["Secret", "Santa"];

const assurances = [
  { icon: Users, label: "No accounts" },
  { icon: EyeOff, label: "Draw stays secret" },
  { icon: Gift, label: "Wishlists optional" },
  { icon: Snowflake, label: "Gifts in person" },
];

export function Hero({ onJoin }: { onJoin: () => void }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });

  const copyY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -70]);
  const sealY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -150]);
  const fade = useTransform(scrollYProgress, [0, 0.85], [1, reduce ? 1 : 0.15]);

  return (
    <section ref={ref} className="relative overflow-hidden pt-3 sm:pt-8">
      <LightStrand count={16} className="px-3 sm:px-8" />

      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 pb-14 pt-8 sm:px-6 sm:pb-20 sm:pt-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-6 lg:pb-28 lg:pt-14">
        <motion.div style={{ y: copyY, opacity: fade }} className="relative">
          {/* the seal stands in for the full composition on phones */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
            className="mb-8 flex justify-center sm:hidden"
          >
            <HeroSeal compact />
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="eyebrow mb-4 text-center sm:mb-6 sm:text-left"
          >
            Private gift exchange · Christmas
          </motion.p>

          <h1 className="display text-center text-[clamp(3.6rem,19vw,5.6rem)] leading-[0.84] sm:text-left sm:text-[clamp(4.5rem,13vw,7rem)] lg:text-[clamp(6rem,9.4vw,10rem)]">
            {words.map((word, index) => (
              <span key={word} className="block overflow-hidden pb-[0.06em]">
                <motion.span
                  initial={reduce ? { opacity: 0 } : { y: "108%" }}
                  animate={reduce ? { opacity: 1 } : { y: "0%" }}
                  transition={{ duration: reduce ? 0.4 : 1.15, delay: 0.14 + index * 0.12, ease: [0.22, 1, 0.36, 1] }}
                  className={`block ${index === 1 ? "gold-text gold-text-animated italic" : "text-ivory-50"}`}
                >
                  {word}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="mx-auto mt-6 max-w-lg text-center sm:mx-0 sm:mt-7 sm:text-left"
          >
            <p className="display text-[1.4rem] italic leading-snug text-gold-200/90 sm:text-2xl lg:text-3xl">
              A little mystery. A lot of Christmas magic.
            </p>
            <p className="mt-3.5 text-[0.9rem] leading-relaxed text-ivory-300/78 sm:mt-4 sm:text-base">
              Create a group, send one invite link, and let everyone draw a name at random. Each guest privately opens a
              golden envelope to discover who they're buying for — then you all exchange the gifts in person.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.66 }}
            className="mx-auto mt-8 flex max-w-md flex-col gap-3 sm:mx-0 sm:max-w-none sm:flex-row sm:items-center sm:gap-4"
          >
            <Link href="/create" className="btn btn-gold w-full px-8 py-4 sm:w-auto">
              Create a group <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <button type="button" onClick={onJoin} className="btn btn-outline w-full px-8 py-4 sm:w-auto">
              Join a group
            </button>
          </motion.div>

          <motion.ul
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.85 }}
            className="mx-auto mt-9 grid max-w-md grid-cols-2 gap-x-4 gap-y-3 sm:mx-0 sm:max-w-none sm:flex sm:flex-wrap sm:gap-x-7"
          >
            {assurances.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="flex items-center justify-center gap-2 text-[0.6rem] uppercase tracking-[0.16em] text-ivory-500 sm:justify-start sm:text-[0.66rem] sm:tracking-[0.2em]"
              >
                <Icon className="h-3.5 w-3.5 shrink-0 text-gold-400/80" aria-hidden />
                {label}
              </li>
            ))}
          </motion.ul>
        </motion.div>

        <motion.div
          style={{ y: sealY }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.2, delay: 0.25 }}
          className="relative"
        >
          <HeroVisual />
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: reduce ? 0.6 : [0.25, 0.8, 0.25] }}
        transition={{ duration: 3.4, repeat: reduce ? 0 : Infinity }}
        className="pointer-events-none absolute bottom-5 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 lg:flex"
      >
        <span className="h-10 w-px bg-gradient-to-b from-transparent via-gold-400/60 to-transparent" />
        <span className="text-[0.55rem] uppercase tracking-[0.4em] text-ivory-500">Scroll</span>
      </motion.div>
    </section>
  );
}
