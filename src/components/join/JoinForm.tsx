"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CalendarClock, Check, Copy, Lock, MapPin, Snowflake, UserRound, Users } from "lucide-react";
import { api, absoluteUrl, errorMessage } from "@/lib/api-client";
import { formatEventDate, formatEventTime, formatZoneAbbreviation } from "@/lib/datetime";
import { useCopy, useLocalPasses } from "@/lib/hooks";
import type { GroupSummary, JoinGroupResult } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { GoldenBurst } from "@/components/fx/GoldenBurst";

export function GroupCard({ group }: { group: GroupSummary }) {
  const zone = formatZoneAbbreviation(group.eventAt, group.timezone);

  return (
    <div className="panel panel-deep p-5 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <p className="eyebrow mb-2">You're invited to</p>
          <h1 className="display text-[clamp(1.8rem,7.5vw,2.5rem)] leading-tight text-ivory-50 sm:text-[clamp(2.1rem,6.5vw,3.2rem)]">
            {group.name}
          </h1>
        </div>
        <span className="chip shrink-0">
          <Snowflake className="h-3 w-3" aria-hidden /> {group.code}
        </span>
      </div>

      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="flex items-start gap-3">
          <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
          <div>
            <dt className="text-[0.6rem] uppercase tracking-[0.26em] text-ivory-500">When</dt>
            <dd className="mt-1 text-sm text-ivory-100">
              {formatEventDate(group.eventAt, group.timezone)}
              <span className="block text-ivory-300/75">
                {formatEventTime(group.eventAt, group.timezone)} · {zone}
              </span>
            </dd>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
          <div>
            <dt className="text-[0.6rem] uppercase tracking-[0.26em] text-ivory-500">Hosted by</dt>
            <dd className="mt-1 text-sm text-ivory-100">
              {group.organiserName}
              {group.organiserPlays ? (
                <span className="block text-ivory-300/75">Playing in the draw too</span>
              ) : null}
            </dd>
          </div>
        </div>

        {group.location ? (
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
            <div>
              <dt className="text-[0.6rem] uppercase tracking-[0.26em] text-ivory-500">Where</dt>
              <dd className="mt-1 text-sm text-ivory-100">{group.location}</dd>
            </div>
          </div>
        ) : null}

        <div className="flex items-start gap-3">
          <Users className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
          <div>
            <dt className="text-[0.6rem] uppercase tracking-[0.26em] text-ivory-500">Guests so far</dt>
            <dd className="mt-1 text-sm text-ivory-100">
              {group.participantCount} {group.participantCount === 1 ? "person" : "people"}
              <span className="block text-ivory-300/75">Names stay private until the draw</span>
            </dd>
          </div>
        </div>
      </dl>
    </div>
  );
}

export function JoinForm({ group, code }: { group: GroupSummary; code: string }) {
  const reduce = useReducedMotion();
  const router = useRouter();
  const { copy, copied } = useCopy();
  const { savePass } = useLocalPasses();

  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<JoinGroupResult | null>(null);
  const [secondsToPage, setSecondsToPage] = useState(9);

  const privateUrl = useMemo(() => (result ? absoluteUrl(result.participantUrl) : ""), [result]);

  useEffect(() => {
    if (!result) return;
    savePass({
      kind: "participant",
      token: result.participantToken,
      title: result.group.name,
      href: result.participantUrl,
    });
  }, [result, savePass]);

  useEffect(() => {
    if (!result) return;
    if (secondsToPage <= 0) {
      router.replace(result.participantUrl);
      return;
    }
    const id = setTimeout(() => setSecondsToPage((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [result, secondsToPage, router]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError("Please enter your name so your group can recognise you.");
      return;
    }
    setSubmitting(true);
    try {
      setResult(await api.join(code, name));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!group.joinOpen) {
    return (
      <div className="space-y-6">
        <GroupCard group={group} />
        <div className="panel p-6 text-center sm:p-9">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-gold-400/35 bg-pine-700/40">
            <Lock className="h-6 w-6 text-gold-300" aria-hidden />
          </span>
          <h2 className="display text-[1.7rem] leading-tight text-ivory-50 sm:text-3xl">This group has already drawn</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ivory-300/78">
            The organiser started the Secret Santa draw, so no more guests can join. If you were part of it, open your
            own private link to reveal your name.
          </p>
          <Link href="/" className="btn btn-outline mt-6 px-6 py-3">
            Back home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait">
      {!result ? (
        <motion.div
          key="join"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, y: reduce ? 0 : -22 }}
          className="space-y-6"
        >
          <GroupCard group={group} />

          <form onSubmit={submit} className="panel p-5 sm:p-8">
            <label className="field-label" htmlFor="name">
              Your name
            </label>
            <div className="relative">
              <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-300/70" aria-hidden />
              <input
                id="name"
                className="field pl-10"
                placeholder="The name your group knows you by"
                value={name}
                maxLength={60}
                autoComplete="given-name"
                onChange={(event) => {
                  setName(event.target.value);
                  setError(null);
                }}
              />
            </div>

            <AnimatePresence>
              {error ? (
                <motion.p
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  role="alert"
                  className="mt-4 rounded-2xl border border-wine-500/40 bg-wine-700/25 px-4 py-3 text-sm text-ivory-100"
                >
                  {error}
                </motion.p>
              ) : null}
            </AnimatePresence>

            <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[0.7rem] leading-relaxed text-ivory-500">
                No account, no password, no email verification.
              </p>
              <Button type="submit" loading={submitting} className="px-7 py-4">
                {submitting ? "Taking your seat…" : "Join the group"}
                {!submitting ? <ArrowRight className="h-4 w-4" aria-hidden /> : null}
              </Button>
            </div>
          </form>
        </motion.div>
      ) : (
        <motion.div
          key="joined"
          initial={{ opacity: 0, y: reduce ? 0 : 26 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative space-y-6"
        >
          <GoldenBurst count={30} spread={280} trigger={1} />

          <div className="panel panel-deep relative overflow-hidden p-6 text-center sm:p-11">
            <motion.span
              initial={{ scale: 0.4, opacity: 0, rotate: -16 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 190, damping: 13, delay: 0.08 }}
              className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-gold-400/50 bg-[radial-gradient(circle_at_32%_28%,#1a6b47,#0a2317_58%,#050f0a)] shadow-[0_0_44px_-8px_rgba(216,184,120,0.85)]"
            >
              <Check className="h-8 w-8 text-gold-200" aria-hidden />
            </motion.span>

            <p className="eyebrow mb-3">Welcome to {result.group.name}</p>
            <h1 className="display text-[clamp(2rem,9vw,2.8rem)] leading-tight text-ivory-50 sm:text-[clamp(2.2rem,7.5vw,3.6rem)]">
              {result.name}
            </h1>
            <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ivory-300/80">
              You're in. {result.group.participantCount} of you are waiting for the organiser to draw names — and your
              mystery stays yours alone.
            </p>
          </div>

          <div className="panel p-5 sm:p-7">
            <p className="eyebrow mb-3">Your private link — keep it safe</p>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1 rounded-2xl border border-gold-400/20 bg-night-950/60 px-4 py-3">
                <p className="truncate font-mono text-[0.78rem] text-gold-200/90" title={privateUrl}>
                  {privateUrl}
                </p>
              </div>
              <div className="grid w-full shrink-0 grid-cols-2 gap-2 sm:flex sm:w-auto">
                <Button variant={copied ? "gold" : "outline"} onClick={() => void copy(privateUrl)} className="w-full sm:w-auto">
                  {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                  {copied ? "Copied" : "Copy link"}
                </Button>
                <Link href={result.participantUrl} className="btn btn-gold w-full justify-center px-6 sm:w-auto">
                  Open my page
                </Link>
              </div>
            </div>
            <p className="mt-3 text-[0.72rem] leading-relaxed text-ivory-500">
              This link is the only way back to your reveal — anyone who has it can see your name, so don't share it.
              It's also saved on this device for convenience.
            </p>
            <p className="mt-3 text-center text-xs uppercase tracking-[0.24em] text-ivory-500">
              Continuing in {secondsToPage}s
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
