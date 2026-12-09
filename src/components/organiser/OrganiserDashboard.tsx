"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  CalendarClock,
  CheckCircle2,
  Copy,
  Crown,
  Gift,
  Lock,
  MapPin,
  RefreshCw,
  Snowflake,
  UserRoundX,
  Users,
  Wand2,
  Check,
} from "lucide-react";
import { api, absoluteUrl, errorMessage } from "@/lib/api-client";
import { formatEventDate, formatEventTime, formatZoneAbbreviation } from "@/lib/datetime";
import { useCopy, useLocalPasses } from "@/lib/hooks";
import type { OrganiserView } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Countdown } from "@/components/Countdown";
import { ShareLinks } from "@/components/ShareLinks";
import { DrawSequence } from "@/components/DrawSequence";

const POLL_MS = 8000;

export function OrganiserDashboard({ token, initial }: { token: string; initial: OrganiserView }) {
  const reduce = useReducedMotion();
  const { copy, copied } = useCopy(1600);
  const { copy: copyPlayer, copied: playerCopied } = useCopy(1800);

  const [view, setView] = useState<OrganiserView>(initial);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [drawOpen, setDrawOpen] = useState(false);
  const [shuffleNames, setShuffleNames] = useState<string[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const { savePass } = useLocalPasses();

  // Convenience only: remember this organiser pass (and player pass, if any) on this device.
  useEffect(() => {
    savePass({ kind: "organiser", token, title: view.group.name, href: `/organiser/${token}` });
    if (view.player) {
      savePass({ kind: "participant", token: view.player.token, title: view.group.name, href: view.player.url });
    }
  }, [savePass, token, view.group.name, view.player]);

  const refresh = useCallback(async () => {
    try {
      setSyncing(true);
      const next = await api.organiser(token);
      setView(next);
      setLastSync(new Date());
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSyncing(false);
    }
  }, [token]);

  useEffect(() => {
    const id = setInterval(() => {
      if (!document.hidden) void refresh();
    }, POLL_MS);
    return () => clearInterval(id);
  }, [refresh]);

  const drawn = view.drawn;
  const count = view.participants.length;
  const canDraw = !drawn && count >= 2;
  const zone = formatZoneAbbreviation(view.group.eventAt, view.group.timezone);

  const startDraw = async () => {
    setDrawing(true);
    setNotice(null);
    try {
      const result = await api.draw(token);
      setView(result.view);
      setShuffleNames(result.shuffle);
      setConfirmOpen(false);
      setDrawOpen(true);
    } catch (err) {
      setNotice(errorMessage(err));
      setConfirmOpen(false);
    } finally {
      setDrawing(false);
    }
  };

  const removeParticipant = async (id: string, name: string) => {
    setRemoving(id);
    setNotice(null);
    try {
      const next = await api.removeParticipant(token, id);
      setView(next);
      setNotice(`${name} was removed from the group.`);
    } catch (err) {
      setNotice(errorMessage(err));
    } finally {
      setRemoving(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* ---------------- header ---------------- */}
      <motion.header
        initial={{ opacity: 0, y: reduce ? 0 : 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="panel panel-deep p-5 sm:p-9"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <p className="eyebrow mb-2 flex items-center gap-2">
              <Crown className="h-3.5 w-3.5 text-gold-300" aria-hidden /> Organiser dashboard
            </p>
            <h1 className="display text-[clamp(1.85rem,7.6vw,2.6rem)] leading-tight text-ivory-50 sm:text-[clamp(2.2rem,7vw,3.6rem)]">
              {view.group.name}
            </h1>
            <p className="mt-2 text-sm text-ivory-300/78">
              Hosted by <span className="text-gold-200">{view.organiserName}</span>
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className="chip">
              <Snowflake className="h-3 w-3" aria-hidden /> {view.group.code}
            </span>
            <span className={`chip ${drawn ? "border-gold-400/50! text-gold-200!" : ""}`}>
              {drawn ? <Lock className="h-3 w-3" aria-hidden /> : <Users className="h-3 w-3" aria-hidden />}
              {drawn ? "Draw complete" : `${count} ${count === 1 ? "guest" : "guests"}`}
            </span>
          </div>
        </div>

        <div className="hairline my-6 opacity-70" />

        <dl className="grid gap-4 sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
            <div>
              <dt className="text-[0.58rem] uppercase tracking-[0.26em] text-ivory-500">Exchange</dt>
              <dd className="mt-1 text-sm text-ivory-100">
                {formatEventDate(view.group.eventAt, view.group.timezone)}
                <span className="block text-ivory-300/72">
                  {formatEventTime(view.group.eventAt, view.group.timezone)} · {zone}
                </span>
              </dd>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
            <div>
              <dt className="text-[0.58rem] uppercase tracking-[0.26em] text-ivory-500">Location</dt>
              <dd className="mt-1 text-sm text-ivory-100">{view.group.location ?? "To be announced"}</dd>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Users className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden />
            <div>
              <dt className="text-[0.58rem] uppercase tracking-[0.26em] text-ivory-500">Guests</dt>
              <dd className="mt-1 text-sm text-ivory-100">
                {count} {count === 1 ? "person" : "people"}
                <span className="block text-ivory-300/72">{drawn ? "List locked" : "Joining open"}</span>
              </dd>
            </div>
          </div>
        </dl>
      </motion.header>

      {/* ---------------- you are playing too ---------------- */}
      {view.player ? (
        <motion.section
          initial={{ opacity: 0, y: reduce ? 0 : 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.04 }}
          className="panel panel-deep relative overflow-hidden p-5 sm:p-7"
        >
          <span
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[radial-gradient(circle,rgba(210,38,48,0.32),transparent_70%)] blur-xl"
          />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="eyebrow mb-2 flex items-center gap-2">
                <Gift className="h-3.5 w-3.5 text-holly-400" aria-hidden /> You’re playing too
              </p>
              <h2 className="display text-xl leading-tight text-ivory-50 sm:text-2xl">
                Your name is in the hat, <span className="gold-text italic">{view.player.name}</span>
              </h2>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-ivory-300/78 sm:text-sm">
                Your reveal and your own wishlist live on your private player page. This dashboard still can’t see a
                single pairing — yours included.
              </p>
              <span className="chip mt-3">
                {view.player.revealed
                  ? "Envelope opened"
                  : drawn
                    ? "Ready to reveal"
                    : "Waiting for the draw"}
              </span>
            </div>
            <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
              <Button
                variant={playerCopied ? "gold" : "outline"}
                onClick={() => void copyPlayer(absoluteUrl(view.player!.url))}
                className="px-5 py-3.5"
              >
                {playerCopied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                {playerCopied ? "Copied" : "Copy player link"}
              </Button>
              <Link href={view.player.url} className="btn btn-gold justify-center px-6 py-3.5">
                Open my player page
              </Link>
            </div>
          </div>
        </motion.section>
      ) : null}

      {/* ---------------- countdown ---------------- */}
      <motion.section
        initial={{ opacity: 0, y: reduce ? 0 : 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.08 }}
        className="panel p-4 sm:p-8"
      >
        <p className="eyebrow mb-4 text-center sm:mb-5">The countdown</p>
        <Countdown eventAt={view.group.eventAt} timezone={view.group.timezone} />
      </motion.section>

      {/* ---------------- invite ---------------- */}
      {!drawn ? (
        <motion.section
          initial={{ opacity: 0, y: reduce ? 0 : 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.14 }}
        >
          <ShareLinks
            path={`/join/${view.group.code}`}
            groupName={view.group.name}
            eventLabel={`${formatEventDate(view.group.eventAt, view.group.timezone)}, ${formatEventTime(
              view.group.eventAt,
              view.group.timezone,
            )} ${zone}`}
          />
        </motion.section>
      ) : null}

      {/* ---------------- participants ---------------- */}
      <motion.section
        initial={{ opacity: 0, y: reduce ? 0 : 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.2 }}
        className="panel p-5 sm:p-8"
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow mb-1.5">Guest list</p>
            <h2 className="display text-xl text-ivory-50 sm:text-3xl">
              {count} {count === 1 ? "name" : "names"} in the hat
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-[0.62rem] uppercase tracking-[0.2em] text-ivory-500 sm:inline">
              {syncing ? "Syncing…" : lastSync ? "Auto-updating" : "Live"}
            </span>
            <button
              type="button"
              onClick={() => void refresh()}
              className="btn btn-quiet px-3.5! py-2!"
              aria-label="Refresh guest list"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} aria-hidden />
            </button>
          </div>
        </div>

        {count === 0 ? (
          <div className="rounded-3xl border border-dashed border-gold-400/25 px-6 py-12 text-center">
            <Snowflake className="mx-auto mb-4 h-6 w-6 text-gold-300/70" aria-hidden />
            <p className="display text-2xl text-ivory-50">Nobody has joined yet</p>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ivory-300/72">
              Send the invitation link above. Guests only need to type their name — the list fills itself in here.
            </p>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            <AnimatePresence initial={false}>
              {view.participants.map((participant, index) => (
                <motion.li
                  key={participant.id}
                  layout
                  initial={{ opacity: 0, y: reduce ? 0 : 14, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.22 } }}
                  transition={{ duration: 0.45, delay: Math.min(index * 0.03, 0.3), ease: [0.22, 1, 0.36, 1] }}
                  className="panel panel-hover group flex items-center gap-3 rounded-2xl! px-4 py-3.5"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold-400/30 bg-[radial-gradient(circle_at_32%_28%,#17603f,#050f0a)] text-sm text-gold-200">
                    {participant.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-ivory-50">{participant.name}</span>
                    <span className="block text-[0.6rem] uppercase tracking-[0.2em] text-ivory-500">
                      {view.player?.id === participant.id ? (
                        <span className="text-holly-300">You · organiser</span>
                      ) : (
                        <>Joined {new Date(participant.joinedAt).toLocaleDateString()}</>
                      )}
                    </span>
                  </span>
                  {!drawn && view.player?.id !== participant.id ? (
                    <button
                      type="button"
                      onClick={() => void removeParticipant(participant.id, participant.name)}
                      disabled={removing === participant.id}
                      aria-label={`Remove ${participant.name}`}
                      className="rounded-full p-2 text-ivory-500 opacity-70 transition hover:bg-wine-700/40 hover:text-ivory-50 disabled:opacity-40"
                    >
                      <UserRoundX className="h-4 w-4" aria-hidden />
                    </button>
                  ) : view.player?.id === participant.id ? (
                    <Crown className="h-4 w-4 shrink-0 text-holly-400" aria-label="You, the organiser" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-gold-400/50" aria-hidden />
                  )}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}

        <AnimatePresence>
          {notice ? (
            <motion.p
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-4 rounded-2xl border border-gold-400/25 bg-pine-700/25 px-4 py-3 text-sm text-ivory-100"
            >
              {notice}
            </motion.p>
          ) : null}
        </AnimatePresence>
      </motion.section>

      {/* ---------------- draw ---------------- */}
      <motion.section
        initial={{ opacity: 0, y: reduce ? 0 : 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.26 }}
        className="panel panel-deep relative overflow-hidden p-5 text-center sm:p-10"
      >
        {!drawn ? (
          <>
            <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-gold-400/40 bg-[radial-gradient(circle,rgba(216,184,120,0.24),transparent_70%)]">
              <Wand2 className="h-6 w-6 text-gold-300" aria-hidden />
            </span>
            <h2 className="display text-[1.7rem] leading-tight text-ivory-50 sm:text-4xl">Start the Secret Santa draw</h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-ivory-300/78">
              Names are matched at random on the server — everyone gives once, everyone receives once, nobody draws
              themselves. It happens once and then the guest list locks.
            </p>

            <div className="mt-7 flex flex-col items-center gap-3">
              <Button onClick={() => setConfirmOpen(true)} disabled={!canDraw} className="px-8 py-4">
                {canDraw ? "Draw the names" : `Waiting for guests (${count}/2)`}
              </Button>
              {!canDraw ? (
                <p className="text-xs text-ivory-500">At least two people need to join before you can draw.</p>
              ) : (
                <p className="text-xs uppercase tracking-[0.22em] text-gold-200/70">
                  You won't see the pairs — that's the point
                </p>
              )}
            </div>
          </>
        ) : (
          <>
            <motion.span
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 180, damping: 14 }}
              className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-gold-400/50 bg-[radial-gradient(circle_at_32%_28%,#1a6b47,#050f0a)] shadow-[0_0_40px_-8px_rgba(216,184,120,0.8)]"
            >
              <CheckCircle2 className="h-6 w-6 text-gold-200" aria-hidden />
            </motion.span>
            <h2 className="display text-[1.7rem] leading-tight text-ivory-50 sm:text-4xl">The draw is complete</h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-ivory-300/78">
              {count} envelopes are sealed
              {view.drawnAt ? ` since ${new Date(view.drawnAt).toLocaleString()}` : ""}. The guest list is locked and the
              pairs are hidden from you — each guest opens their own, privately.
            </p>
            <div className="mx-auto mt-6 flex max-w-md flex-col gap-3">
              <div className="rounded-2xl border border-gold-400/20 bg-night-950/50 px-4 py-3 text-left">
                <p className="text-[0.6rem] uppercase tracking-[0.24em] text-ivory-500">Say this to your group</p>
                <p className="mt-1.5 text-sm italic leading-relaxed text-ivory-100">
                  "The names are drawn — open your private link and hit reveal."
                </p>
              </div>
              <Button variant="outline" onClick={() => void copy(absoluteUrl(`/join/${view.group.code}`))}>
                {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                {copied ? "Invite link copied" : "Copy invite link again"}
              </Button>
            </div>
          </>
        )}
      </motion.section>

      <AnimatePresence>
        {error ? (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="alert"
            className="rounded-2xl border border-wine-500/40 bg-wine-700/25 px-4 py-3 text-center text-sm text-ivory-100"
          >
            {error}{" "}
            <Link href="/" className="underline decoration-gold-400/50 underline-offset-4">
              Back home
            </Link>
          </motion.p>
        ) : null}
      </AnimatePresence>

      {/* ---------------- confirm dialog ---------------- */}
      <Dialog
        open={confirmOpen}
        onClose={() => (drawing ? undefined : setConfirmOpen(false))}
        eyebrow="This cannot be undone"
        title="Start the draw?"
      >
        <ul className="space-y-2.5 text-sm leading-relaxed text-ivory-300/82">
          {[
            `${count} guests will be matched at random using a cryptographically secure draw on the server.`,
            "Nobody draws themselves; everyone gives one gift and receives one gift.",
            "The guest list locks — nobody can join or be removed afterwards.",
            "You will not be shown the pairs. Each guest reveals their own name privately.",
          ].map((line) => (
            <li key={line} className="flex gap-3">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-gold-400" aria-hidden />
              {line}
            </li>
          ))}
        </ul>

        <AnimatePresence>
          {notice ? (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mt-4 rounded-2xl border border-wine-500/40 bg-wine-700/25 px-4 py-2.5 text-sm text-ivory-100"
            >
              {notice}
            </motion.p>
          ) : null}
        </AnimatePresence>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Button onClick={() => void startDraw()} loading={drawing} fullWidth className="py-4">
            {drawing ? "Drawing…" : "Yes, draw the names"}
          </Button>
          <Button variant="quiet" onClick={() => setConfirmOpen(false)} disabled={drawing} fullWidth className="py-4">
            Not yet
          </Button>
        </div>
      </Dialog>

      <DrawSequence
        open={drawOpen}
        names={shuffleNames}
        onComplete={() => {
          setDrawOpen(false);
          void refresh();
        }}
      />
    </div>
  );
}
