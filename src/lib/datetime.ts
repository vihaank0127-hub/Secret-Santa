/**
 * Timezone utilities.
 *
 * The exchange date is captured as a *local* wall-clock time plus an IANA zone
 * (e.g. "2026-12-24T19:00" + "Europe/Berlin") and stored as a single ISO
 * instant. Every countdown in the app is derived from that instant, so the
 * clock is correct for the event's timezone no matter where guests open it.
 */

const dtfCache = new Map<string, Intl.DateTimeFormat>();

function formatter(timeZone: string) {
  let cached = dtfCache.get(timeZone);
  if (!cached) {
    cached = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    dtfCache.set(timeZone, cached);
  }
  return cached;
}

/** Milliseconds to add to a UTC instant to get the wall clock in `timeZone`. */
function offsetAt(instant: Date, timeZone: string): number {
  const parts = formatter(timeZone).formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const year = get("year");
  const month = get("month");
  const day = get("day");
  let hour = get("hour");
  if (hour === 24) hour = 0; // some environments emit 24 for midnight
  const asUtc = Date.UTC(year, month - 1, day, hour, get("minute"), get("second"));
  return asUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** "2026-12-24T19:00" + "Europe/Berlin" -> ISO instant. */
export function zonedTimeToIso(local: string, timeZone: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return null;
  if (!isValidTimeZone(timeZone)) return null;
  const naive = new Date(`${local}:00Z`);
  if (Number.isNaN(naive.getTime())) return null;
  // Two-pass so DST transitions resolve to the correct offset.
  const first = new Date(naive.getTime() - offsetAt(naive, timeZone));
  const second = new Date(naive.getTime() - offsetAt(first, timeZone));
  return second.toISOString();
}

export function formatEventDate(iso: string, timeZone: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatEventTime(iso: string, timeZone: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatZoneAbbreviation(iso: string, timeZone: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return timeZone;
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone, timeZoneName: "short" }).formatToParts(date);
  return parts.find((p) => p.type === "timeZoneName")?.value ?? timeZone;
}

export function viewerZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export type CountdownParts = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  total: number;
  finished: boolean;
};

export function countdownParts(iso: string, now: number = Date.now()): CountdownParts {
  const target = new Date(iso).getTime();
  const total = target - now;
  if (Number.isNaN(target)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, total: 0, finished: false };
  }
  if (total <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, total, finished: true };
  }
  return {
    days: Math.floor(total / 86_400_000),
    hours: Math.floor((total / 3_600_000) % 24),
    minutes: Math.floor((total / 60_000) % 60),
    seconds: Math.floor((total / 1000) % 60),
    total,
    finished: false,
  };
}
