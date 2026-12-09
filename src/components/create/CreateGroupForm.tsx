"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Copy,
  Crown,
  Gauge,
  Gift,
  Globe2,
  MapPin,
  PartyPopper,
  Sparkles,
  UserRound,
} from "lucide-react";
import { api, absoluteUrl, errorMessage } from "@/lib/api-client";
import { formatEventDate, formatEventTime, formatZoneAbbreviation, viewerZone } from "@/lib/datetime";
import { createGroupSchema, firstIssue } from "@/lib/validation";
import { useCopy, useLocalPasses } from "@/lib/hooks";
import type { CreateGroupResult } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { ShareLinks } from "@/components/ShareLinks";
import { GoldenBurst } from "@/components/fx/GoldenBurst";

const COMMON_ZONES = [
  "Europe/London",
  "Europe/Dublin",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Madrid",
  "Europe/Rome",
  "Europe/Amsterdam",
  "Europe/Stockholm",
  "Europe/Warsaw",
  "Europe/Athens",
  "Europe/Istanbul",
  "Africa/Lagos",
  "Africa/Johannesburg",
  "Asia/Dubai",
  "Asia/Karachi",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Asia/Manila",
  "Asia/Tokyo",
  "Australia/Sydney",
  "Australia/Perth",
  "Pacific/Auckland",
  "America/Sao_Paulo",
  "America/New_York",
  "America/Toronto",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Mexico_City",
  "UTC",
];

function defaultEventDate(): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), 11, 24, 19, 0, 0);
  if (target.getTime() < now.getTime()) target.setFullYear(now.getFullYear() + 1);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(target.getDate())}T${pad(target.getHours())}:${pad(
    target.getMinutes(),
  )}`;
}

export function CreateGroupForm() {
  const reduce = useReducedMotion();
  const { savePass } = useLocalPasses();
  const { copy: copyPlayerLink, copied: playerLinkCopied } = useCopy(1800);

  const [organiserName, setOrganiserName] = useState("");
  const [plays, setPlays] = useState(true);
  const [groupName, setGroupName] = useState("");
  const [eventLocal, setEventLocal] = useState(defaultEventDate);
  const [location, setLocation] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<CreateGroupResult | null>(null);
  const [secondsToDash, setSecondsToDash] = useState(9);
  const successRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setTimezone(viewerZone());
  }, []);

  const zones = useMemo(() => {
    const detected = viewerZone();
    const list = new Set([detected, ...COMMON_ZONES]);
    return [...list].sort();
  }, []);

  const previewIso = useMemo(() => {
    const naive = new Date(`${eventLocal}:00`);
    return Number.isNaN(naive.getTime()) ? null : naive.toISOString();
  }, [eventLocal]);

  // Success phase: save the pass, then walk the organiser to their dashboard.
  useEffect(() => {
    if (!result) return;
    savePass({
      kind: "organiser",
      token: result.organiserToken,
      title: result.group.name,
      href: result.organiserUrl,
    });
    if (result.player) {
      savePass({
        kind: "participant",
        token: result.player.token,
        title: result.group.name,
        href: result.player.url,
      });
    }
    successRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, [result, savePass, reduce]);

  useEffect(() => {
    if (!result) return;
    if (secondsToDash <= 0) {
      window.location.assign(result.organiserUrl);
      return;
    }
    const id = setTimeout(() => setSecondsToDash((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [result, secondsToDash]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const parsed = createGroupSchema.safeParse({
      organiserName,
      groupName,
      eventLocal,
      timezone,
      location,
      organiserPlays: plays,
    });
    if (!parsed.success) {
      setFormError(firstIssue(parsed.error));
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createGroup(parsed.data);
      setResult(created);
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const field = (key: string, label: string, children: React.ReactNode, hint?: string) => (
    <motion.div
      initial={{ opacity: 0, y: reduce ? 0 : 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      <label className="field-label" htmlFor={key}>
        {label}
      </label>
      {children}
      {hint ? <p className="mt-2 text-[0.7rem] leading-relaxed text-ivory-500">{hint}</p> : null}
    </motion.div>
  );

  return (
    <AnimatePresence mode="wait">
      {!result ? (
        <motion.div
          key="form"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, y: reduce ? 0 : -24 }}
          transition={{ duration: 0.5 }}
        >
          <p className="eyebrow mb-4">Step one</p>
          <h1 className="display text-[clamp(2.1rem,9vw,3rem)] leading-[1.02] text-ivory-50 sm:text-[clamp(2.6rem,8vw,4.2rem)]">
            Create your <span className="gold-text italic">group</span>
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-ivory-300/78 sm:text-base">
            Four details and you'll have an invite link to share. No account, no password — your private organiser link
            is the only key you need.
          </p>

          <form onSubmit={submit} className="panel mt-7 space-y-5 p-5 sm:mt-9 sm:space-y-6 sm:p-8" noValidate>
            {field(
              "organiserName",
              "Your name (the organiser)",
              <div className="relative">
                <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-300/70" aria-hidden />
                <input
                  id="organiserName"
                  className="field pl-10"
                  placeholder="e.g. Amara Okafor"
                  value={organiserName}
                  maxLength={60}
                  autoComplete="name"
                  onChange={(e) => setOrganiserName(e.target.value)}
                />
              </div>,
              "Shown to guests on the invite page so they know who's running it.",
            )}

            <motion.div
              initial={{ opacity: 0, y: reduce ? 0 : 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-start gap-4 rounded-2xl border border-gold-400/22 bg-night-950/45 p-4 sm:p-5"
            >
              <button
                type="button"
                role="switch"
                aria-checked={plays}
                aria-label="I am playing too — add me to the draw"
                onClick={() => setPlays((value) => !value)}
                className={`relative mt-0.5 h-8 w-14 shrink-0 rounded-full border transition-colors duration-300 ${
                  plays
                    ? "border-gold-300/60 bg-[linear-gradient(120deg,#e7cf9c,#c19a4f)] shadow-[0_0_18px_-4px_rgba(216,184,120,0.8)]"
                    : "border-ivory-500/40 bg-white/5"
                }`}
              >
                <motion.span
                  className="absolute top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-ivory-50 shadow-[0_2px_8px_rgba(0,0,0,0.45)]"
                  animate={{ left: plays ? "1.65rem" : "0.25rem" }}
                  transition={{ type: "spring", stiffness: 420, damping: 30 }}
                />
              </button>
              <div className="min-w-0">
                <p className="text-sm font-medium text-ivory-50">I’m playing too</p>
                <p className="mt-1 text-xs leading-relaxed text-ivory-300/75">
                  You’ll be added to the hat
                  {organiserName.trim() ? (
                    <>
                      {" "}
                      as <span className="text-gold-200">{organiserName.trim()}</span>
                    </>
                  ) : null}{" "}
                  and get a private player link for your own reveal and wishlist. Your organiser dashboard still never
                  shows anyone’s match — not even yours.
                </p>
              </div>
            </motion.div>

            {field(
              "groupName",
              "Group name",
              <div className="relative">
                <Sparkles className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-300/70" aria-hidden />
                <input
                  id="groupName"
                  className="field pl-10"
                  placeholder="e.g. The Office Secret Santa"
                  value={groupName}
                  maxLength={60}
                  onChange={(e) => setGroupName(e.target.value)}
                />
              </div>,
            )}

            <div className="grid gap-6 sm:grid-cols-2">
              {field(
                "eventLocal",
                "Gift exchange date & time",
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-300/70" aria-hidden />
                  <input
                    id="eventLocal"
                    type="datetime-local"
                    className="field pl-10"
                    value={eventLocal}
                    onChange={(e) => setEventLocal(e.target.value)}
                  />
                </div>,
              )}

              {field(
                "timezone",
                "Timezone",
                <div className="relative">
                  <Globe2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-300/70" aria-hidden />
                  <select
                    id="timezone"
                    className="field appearance-none pl-10 pr-9"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                  >
                    {zones.map((zone) => (
                      <option key={zone} value={zone} className="bg-night-900">
                        {zone.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gold-300/70">▾</span>
                </div>,
                previewIso
                  ? `Countdown runs on ${formatZoneAbbreviation(previewIso, timezone)} time.`
                  : "The countdown uses this zone.",
              )}
            </div>

            {field(
              "location",
              "Where you're exchanging (optional)",
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-300/70" aria-hidden />
                <input
                  id="location"
                  className="field pl-10"
                  placeholder="e.g. Marta's kitchen, 8pm"
                  value={location}
                  maxLength={120}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>,
            )}

            <AnimatePresence>
              {formError ? (
                <motion.p
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  role="alert"
                  className="rounded-2xl border border-wine-500/40 bg-wine-700/25 px-4 py-3 text-sm text-ivory-100"
                >
                  {formError}
                </motion.p>
              ) : null}
            </AnimatePresence>

            <div className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.2em] text-ivory-500">
                <Gauge className="h-3.5 w-3.5 text-gold-400/80" aria-hidden /> Takes about 30 seconds
              </p>
              <Button type="submit" loading={submitting} className="w-full px-7 py-4 sm:w-auto">
                {submitting ? "Creating your group…" : "Create the group"}
                {!submitting ? <ArrowRight className="h-4 w-4" aria-hidden /> : null}
              </Button>
            </div>
          </form>

          <ul className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              { icon: Gift, text: "Guests join with one link" },
              { icon: Crown, text: "You keep a private organiser key" },
              { icon: PartyPopper, text: "The draw stays sealed from you" },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="panel flex items-center gap-3 px-4 py-3.5 text-xs text-ivory-300/80">
                <Icon className="h-4 w-4 shrink-0 text-gold-300" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        </motion.div>
      ) : (
        <motion.div
          key="success"
          ref={successRef}
          initial={{ opacity: 0, y: reduce ? 0 : 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          <GoldenBurst count={34} spread={300} trigger={1} />

          <div className="panel panel-deep relative overflow-hidden p-6 text-center sm:p-11">
            <motion.span
              initial={{ scale: 0.4, opacity: 0, rotate: -18 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 190, damping: 13, delay: 0.1 }}
              className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-gold-400/50 bg-[radial-gradient(circle_at_32%_28%,#e2483d,#c1272d_52%,#6d1216)] shadow-[0_0_44px_-8px_rgba(226,72,61,0.75)]"
            >
              <Check className="h-8 w-8 text-gold-200" aria-hidden />
            </motion.span>

            <p className="eyebrow mb-3">Your group is ready</p>
            <h1 className="display text-[clamp(2.2rem,7vw,3.6rem)] text-ivory-50">{result.group.name}</h1>
            <p className="mt-3 text-sm leading-relaxed text-ivory-300/80">
              Hosted by <span className="text-gold-200">{result.group.organiserName}</span> ·{" "}
              {formatEventDate(result.group.eventAt, result.group.timezone)} at{" "}
              {formatEventTime(result.group.eventAt, result.group.timezone)}{" "}
              <span className="text-ivory-500">({formatZoneAbbreviation(result.group.eventAt, result.group.timezone)})</span>
            </p>

            <div className="mx-auto mt-6 flex max-w-xs items-center justify-center gap-3 rounded-2xl border border-gold-400/25 bg-night-950/60 px-4 py-3">
              <span className="text-[0.6rem] uppercase tracking-[0.28em] text-ivory-500">Group code</span>
              <span className="font-mono text-sm tracking-[0.18em] text-gold-200">{result.group.code}</span>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <ShareLinks
              path={result.inviteUrl}
              groupName={result.group.name}
              eventLabel={`${formatEventDate(result.group.eventAt, result.group.timezone)}, ${formatEventTime(
                result.group.eventAt,
                result.group.timezone,
              )}`}
            />

            <div className="panel p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="eyebrow mb-2 flex items-center gap-2">
                    <Crown className="h-3.5 w-3.5 text-gold-300" aria-hidden /> Your private organiser link
                  </p>
                  <p className="truncate font-mono text-xs text-ivory-300/85 sm:text-sm">
                    {absoluteUrl(result.organiserUrl)}
                  </p>
                  <p className="mt-2 text-[0.72rem] leading-relaxed text-ivory-500">
                    Save this. It's how you see guests and start the draw — never share it with participants.
                  </p>
                </div>
                <Link href={result.organiserUrl} className="btn btn-gold w-full shrink-0 px-6 py-3.5 sm:w-auto">
                  Go to dashboard
                </Link>
              </div>
            </div>

            {result.player ? (
              <div className="panel p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="eyebrow mb-2 flex items-center gap-2">
                      <Gift className="h-3.5 w-3.5 text-gold-300" aria-hidden /> Your player link — you’re in the draw
                    </p>
                    <p className="truncate font-mono text-xs text-ivory-300/85 sm:text-sm">
                      {absoluteUrl(result.player.url)}
                    </p>
                    <p className="mt-2 text-[0.72rem] leading-relaxed text-ivory-500">
                      This is where you add your own wishlist and open your golden envelope. Keep it private — it
                      reveals your match.
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                    <Button
                      variant={playerLinkCopied ? "gold" : "outline"}
                      onClick={() => void copyPlayerLink(absoluteUrl(result.player!.url))}
                      className="px-5 py-3.5"
                    >
                      {playerLinkCopied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                      {playerLinkCopied ? "Copied" : "Copy"}
                    </Button>
                    <Link href={result.player.url} className="btn btn-gold justify-center px-6 py-3.5">
                      Open my player page
                    </Link>
                  </div>
                </div>
              </div>
            ) : null}

            <p className="text-center text-xs uppercase tracking-[0.24em] text-ivory-500">
              Opening your dashboard in {secondsToDash}s
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
