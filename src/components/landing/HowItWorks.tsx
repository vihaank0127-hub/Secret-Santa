"use client";

import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { ArrowRight, CalendarClock, ListChecks, MailOpen, Sparkles, UserPlus, Users } from "lucide-react";

const steps = [
  {
    icon: Sparkles,
    title: "Create the group",
    body: "Add a name, the exchange date and where you're meeting. You get an invite link plus a private organiser link — no account, no email. Playing too? Tick the toggle and you're in the hat as well.",
    meta: "About 30 seconds",
  },
  {
    icon: UserPlus,
    title: "Everyone joins",
    body: "Share the link on WhatsApp. Guests type their name and receive their own private link. Duplicates are blocked, and joining closes the moment the draw starts.",
    meta: "Two guests minimum",
  },
  {
    icon: ListChecks,
    title: "Optional wishlists",
    body: "Anyone can list a few ideas with notes and links — or leave it blank and stay mysterious. Only the person who drew you ever sees it.",
    meta: "Never shown to the organiser",
  },
  {
    icon: Users,
    title: "Draw the names",
    body: "One tap runs a cryptographically random draw on the server: everyone gives once, everyone receives once, nobody draws themselves. It happens once.",
    meta: "Pairs stay sealed",
  },
  {
    icon: MailOpen,
    title: "Open your envelope",
    body: "Each guest breaks the wax seal in private and sees a single name. The reveal can be re-opened any time from their own link.",
    meta: "One name, one person",
  },
  {
    icon: CalendarClock,
    title: "Count down, then meet",
    body: "A live countdown in the event's own timezone keeps everyone honest. Then you exchange the real gifts face to face.",
    meta: "The magic happens offline",
  },
];

export function HowItWorks() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.92", "end 0.6"] });
  const lineScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section id="how-it-works" className="relative mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-24 lg:py-28">
      <div className="max-w-2xl">
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.7 }}
          className="eyebrow mb-4 sm:mb-5"
        >
          How it works
        </motion.p>
        <motion.h2
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.8, delay: 0.06 }}
          className="display text-[clamp(2.1rem,8.6vw,3rem)] leading-[1.02] text-ivory-50 sm:text-[clamp(2.6rem,7vw,4.6rem)]"
        >
          Six quiet steps to a <span className="gold-text italic">very loud</span> Christmas.
        </motion.h2>
      </div>

      <div ref={ref} className="relative mt-10 sm:mt-16">
        {/* thread — aligned to the node centres at every breakpoint */}
        <span
          aria-hidden
          className="absolute bottom-6 left-[2.25rem] top-3 w-px -translate-x-1/2 bg-gold-400/12 sm:left-[2.75rem] lg:left-1/2"
        />
        <motion.span
          aria-hidden
          style={{ scaleY: lineScale }}
          className="absolute bottom-6 left-[2.25rem] top-3 w-px -translate-x-1/2 origin-top bg-[linear-gradient(180deg,rgba(231,207,156,0.8),rgba(210,38,48,0.55))] sm:left-[2.75rem] lg:left-1/2"
        />

        <ol className="relative space-y-4 sm:space-y-7">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const right = index % 2 === 1;
            return (
              <li key={step.title} className="relative">
                <motion.span
                  initial={{ opacity: 0, scale: reduce ? 1 : 0.6 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute left-4 top-1 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-gold-400/40 bg-[radial-gradient(circle_at_32%_28%,#17603f,#04100a)] shadow-[0_0_26px_-8px_rgba(216,184,120,0.85)] sm:left-6 lg:left-1/2 lg:-translate-x-1/2"
                >
                  <Icon className="h-4 w-4 text-gold-300" aria-hidden />
                </motion.span>

                <motion.article
                  initial={{ opacity: 0, y: reduce ? 0 : 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  className={`pl-14 sm:pl-[4.75rem] lg:w-[calc(50%-2.75rem)] lg:pl-0 ${
                    right ? "lg:ml-auto lg:text-right" : ""
                  }`}
                >
                  <div className="panel panel-hover p-5 sm:p-7">
                    <div className={`flex items-baseline gap-3 ${right ? "lg:flex-row-reverse" : ""}`}>
                      <span className="display text-3xl leading-none text-gold-400/45 sm:text-4xl">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <h3 className="display text-xl leading-tight text-ivory-50 sm:text-[1.7rem]">{step.title}</h3>
                    </div>
                    <p className="mt-2.5 text-[0.86rem] leading-relaxed text-ivory-300/78 sm:mt-3 sm:text-sm">{step.body}</p>
                    <p className="mt-3.5 text-[0.55rem] uppercase tracking-[0.22em] text-gold-200/65 sm:mt-4 sm:text-[0.6rem] sm:tracking-[0.28em]">
                      {step.meta}
                    </p>
                  </div>
                </motion.article>
              </li>
            );
          })}
        </ol>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 22 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.8 }}
        className="panel panel-deep mt-12 flex flex-col items-center gap-5 p-7 text-center sm:mt-16 sm:gap-6 sm:p-12"
      >
        <h3 className="display max-w-xl text-[clamp(1.7rem,6vw,2.4rem)] leading-tight text-ivory-50 sm:text-4xl">
          Ready when you are. Your group is one link away.
        </h3>
        <Link href="/create" className="btn btn-gold w-full max-w-xs px-7 py-4 sm:w-auto">
          Create a group <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </motion.div>
    </section>
  );
}
