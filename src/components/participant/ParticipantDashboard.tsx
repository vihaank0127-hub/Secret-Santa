"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  CalendarClock,
  Check,
  Copy,
  EyeOff,
  Gift,
  Link2,
  Lock,
  MapPin,
  ShoppingBag,
  UserRound,
} from "lucide-react";
import { api, absoluteUrl, errorMessage } from "@/lib/api-client";
import { formatEventDate, formatEventTime, formatZoneAbbreviation } from "@/lib/datetime";
import { useCopy, useLocalPasses } from "@/lib/hooks";
import type { ParticipantView } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Countdown } from "@/components/Countdown";
import { RevealEnvelope, type RevealState } from "@/components/RevealEnvelope";
import { WishlistEditor } from "./WishlistEditor";
import { GoldenBurst } from "@/components/fx/GoldenBurst";

export function ParticipantDashboard({ token, initial }: { token: string; initial: ParticipantView }) {
  const reduce = useReducedMotion();
  const { copy, copied } = useCopy(1800);
  const { savePass } = useLocalPasses();

  const [view, setView] = useState<ParticipantView>(initial);
  const [state, setState] = useState<RevealState>(initial.revealed ? "revealed" : "sealed");
  const [error, setError] = useState<string | null>(null);
  const [justRevealed, setJustRevealed] = useState(0);

  const privateUrl = absoluteUrl(`/s/${token}`);

  useEffect(() => {
    savePass({ kind: "participant", token, title: view.group.name, href: `/s/${token}` });
  }, [savePass, token, view.group.name]);

  // While the draw hasn't happened, keep an eye out for it.
  const refresh = useCallback(async () => {
    try {
      const next = await api.participant(token);
      setView((current) => (current.revealed ? current : next));
    } catch {
      /* silent — the guest can still use their reveal button */
    }
  }, [token]);

  useEffect(() => {
    if (view.drawn) return;
    const id = setInterval(() => {
      if (!document.hidden) void refresh();
    }, 12000);
    return () => clearInterval(id);
  }, [view.drawn, refresh]);

  useEffect(() => {
    if (initial.revealed) setState("revealed");
  }, [initial.revealed]);

  const reveal = async () => {
    setError(null);
    setState("opening");
    try {
      const next = await api.reveal(token);
      setView(next);
      setState("revealed");
      setJustRevealed((n) => n + 1);
    } catch (err) {
      setError(errorMessage(err));
      setState("sealed");
    }
  };

  const { group, reveal: revealData } = view;
  const zone = formatZoneAbbreviation(group.eventAt, group.timezone);

  return (
    <div className="space-y-6">
      {/* ---------------- header ---------------- */}
      <motion.header
        initial={{ opacity: 0, y: reduce ? 0 : 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="panel panel-deep p-5 sm:p-9"
      >
        <p className="eyebrow mb-2 flex items-center gap-2">
          <EyeOff className="h-3.5 w-3.5 text-gold-300" aria-hidden /> Your private page
        </p>
        <h1 className="display text-[clamp(2rem,6.5vw,3.2rem)] leading-tight text-ivory-50">
          {view.revealed ? (
            <>
              You're buying for <span className="gold-text italic">{revealData?.recipientName}</span>
            </>
          ) : (
            <>
              Hello, <span className="gold-text italic">{view.you.name}</span>
            </>
          )}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ivory-300/78">
          {group.name} · hosted by {group.organiserName} ·{" "}
          {formatEventDate(group.eventAt, group.timezone)}, {formatEventTime(group.eventAt, group.timezone)} {zone}
        </p>
      </motion.header>

      {/* ---------------- countdown ---------------- */}
      <motion.section
        initial={{ opacity: 0, y: reduce ? 0 : 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.06 }}
        className="panel p-6 sm:p-8"
      >
        <p className="eyebrow mb-5 text-center">Until the exchange</p>
        <Countdown eventAt={group.eventAt} timezone={group.timezone} />
        {group.location ? (
          <p className="mt-4 flex items-center justify-center gap-2 text-xs text-ivory-300/72">
            <MapPin className="h-3.5 w-3.5 text-gold-300" aria-hidden /> {group.location}
          </p>
        ) : null}
      </motion.section>

      {/* ---------------- reveal ---------------- */}
      <motion.section
        initial={{ opacity: 0, y: reduce ? 0 : 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.12 }}
        className="panel panel-deep relative overflow-hidden p-4 sm:p-10"
      >
        {justRevealed > 0 ? <GoldenBurst count={36} spread={320} trigger={justRevealed} /> : null}

        <div className="mb-7 text-center sm:mb-8">
          <p className="eyebrow mb-3">
            {view.drawn ? "The envelopes are sealed" : "Not drawn yet"}
          </p>
          <h2 className="display text-[1.6rem] leading-tight text-ivory-50 sm:text-[2.6rem]">
            {view.revealed
              ? "Your Secret Santa gift is for…"
              : view.drawn
                ? "Your name has been drawn"
                : "Your Secret Santa mystery is waiting…"}
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ivory-300/78">
            {view.revealed
              ? "Only you can see this. Buy it, wrap it, and keep a perfectly straight face on the night."
              : view.drawn
                ? "Break the wax seal whenever you're ready — nobody else sees what's inside."
                : "The organiser hasn't drawn the names yet. We'll keep this envelope warm until they do."}
          </p>
        </div>

        <RevealEnvelope
          state={state}
          recipientName={revealData?.recipientName ?? null}
          waiting={view.drawn && !view.revealed}
          error={error}
          onOpen={() => void reveal()}
          onReplay={
            view.revealed
              ? () => {
                  setState("sealed");
                  window.setTimeout(() => setState("revealed"), 260);
                }
              : undefined
          }
        />

        {!view.drawn ? (
          <p className="mt-6 flex items-center justify-center gap-2 text-[0.66rem] uppercase tracking-[0.24em] text-ivory-500">
            <Lock className="h-3 w-3" aria-hidden /> Sealed until the draw
          </p>
        ) : null}
      </motion.section>

      {/* ---------------- recipient wishlist ---------------- */}
      <AnimatePresence>
        {view.revealed && revealData ? (
          <motion.section
            key="recipient"
            initial={{ opacity: 0, y: reduce ? 0 : 22 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="panel p-5 sm:p-8"
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="eyebrow mb-1.5 flex items-center gap-2">
                  <ShoppingBag className="h-3.5 w-3.5 text-gold-300" aria-hidden /> Visible to you alone
                </p>
                <h2 className="display text-xl leading-tight text-ivory-50 sm:text-3xl">
                  {revealData.recipientName}'s wishlist
                </h2>
              </div>
              <span className="chip">
                <Gift className="h-3 w-3" aria-hidden />
                {revealData.wishlist.length} {revealData.wishlist.length === 1 ? "idea" : "ideas"}
              </span>
            </div>

            {revealData.wishlist.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-gold-400/22 px-6 py-10 text-center">
                <Gift className="mx-auto mb-3 h-5 w-5 text-gold-300/70" aria-hidden />
                <p className="display text-xl text-ivory-50">No wishlist yet. Time to get creative!</p>
                <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-ivory-300/72">
                  They chose to keep it a surprise — trust your instincts and pick something they'd never buy
                  themselves.
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {revealData.wishlist.map((item, index) => (
                  <motion.li
                    key={item.id}
                    initial={{ opacity: 0, y: reduce ? 0 : 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: index * 0.06 }}
                    className="panel panel-hover flex items-start gap-3 rounded-2xl! px-4 py-3.5"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gold-400/28 bg-pine-700/45">
                      <Gift className="h-3.5 w-3.5 text-gold-300" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-ivory-50">{item.title}</p>
                      {item.note ? <p className="mt-1 text-xs leading-relaxed text-ivory-300/72">{item.note}</p> : null}
                    </div>
                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-quiet shrink-0 px-3.5! py-2! text-[0.6rem]"
                      >
                        View <span className="sr-only">link for {item.title}</span>
                      </a>
                    ) : null}
                  </motion.li>
                ))}
              </ul>
            )}
          </motion.section>
        ) : null}
      </AnimatePresence>

      {/* ---------------- my wishlist ---------------- */}
      <motion.section
        initial={{ opacity: 0, y: reduce ? 0 : 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.18 }}
      >
        <WishlistEditor token={token} items={view.wishlist} onChange={setView} />
      </motion.section>

      {/* ---------------- details + private link ---------------- */}
      <motion.section
        initial={{ opacity: 0, y: reduce ? 0 : 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.24 }}
        className="grid gap-4 md:grid-cols-2"
      >
        <div className="panel p-5 sm:p-6">
          <p className="eyebrow mb-4">The details</p>
          <dl className="space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
              <div>
                <dt className="text-[0.58rem] uppercase tracking-[0.26em] text-ivory-500">Exchange</dt>
                <dd className="mt-1 text-ivory-100">
                  {formatEventDate(group.eventAt, group.timezone)} · {formatEventTime(group.eventAt, group.timezone)}{" "}
                  <span className="text-ivory-500">{zone}</span>
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
              <div>
                <dt className="text-[0.58rem] uppercase tracking-[0.26em] text-ivory-500">Location</dt>
                <dd className="mt-1 text-ivory-100">{group.location ?? "To be announced"}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
              <div>
                <dt className="text-[0.58rem] uppercase tracking-[0.26em] text-ivory-500">Hosted by</dt>
                <dd className="mt-1 text-ivory-100">{group.organiserName}</dd>
              </div>
            </div>
          </dl>
        </div>

        <div className="panel p-5 sm:p-6">
          <p className="eyebrow mb-4 flex items-center gap-2">
            <Link2 className="h-3.5 w-3.5 text-gold-300" aria-hidden /> Your private link
          </p>
          <p className="break-all rounded-2xl border border-gold-400/20 bg-night-950/55 px-4 py-3 font-mono text-[0.72rem] text-gold-200/90">
            {privateUrl}
          </p>
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <Button variant={copied ? "gold" : "outline"} onClick={() => void copy(privateUrl)} fullWidth className="py-3!">
              {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
              {copied ? "Copied" : "Copy my link"}
            </Button>
          </div>
          <p className="mt-3 text-[0.7rem] leading-relaxed text-ivory-500">
            Bookmark it. It's how you come back to your reveal later — and anyone who opens it sees your name, so keep
            it to yourself.
          </p>
        </div>
      </motion.section>
    </div>
  );
}
