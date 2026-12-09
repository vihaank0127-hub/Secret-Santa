"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Copy-to-clipboard with graceful fallback and a transient "copied" flag. */
export function useCopy(resetAfter = 2000) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const copy = useCallback(
    async (value: string) => {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(value);
        } else {
          const area = document.createElement("textarea");
          area.value = value;
          area.setAttribute("readonly", "");
          area.style.position = "fixed";
          area.style.opacity = "0";
          document.body.appendChild(area);
          area.select();
          document.execCommand("copy");
          document.body.removeChild(area);
        }
        setCopied(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), resetAfter);
        return true;
      } catch {
        return false;
      }
    },
    [resetAfter],
  );

  return { copy, copied };
}

/** Ticking clock for the countdown (1s, pauses when the tab is hidden). */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => {
      if (!document.hidden) setNow(Date.now());
    }, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return now;
}

/* ------------------------------------------------------------------ *
 * Local access passes
 *
 * Private links are the only credentials in this product. We keep a copy in
 * localStorage purely as a convenience so a guest can find their own pass
 * again on the same device — the server remains the source of truth.
 * ------------------------------------------------------------------ */

export type LocalPass = {
  kind: "organiser" | "participant";
  token: string;
  title: string;
  href: string;
  savedAt: string;
};

const PASS_KEY = "secret-santa:passes";

export function readPasses(): LocalPass[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(PASS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LocalPass[];
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

export function useLocalPasses() {
  const [passes, setPasses] = useState<LocalPass[]>([]);

  useEffect(() => {
    setPasses(readPasses());
  }, []);

  const savePass = useCallback((pass: Omit<LocalPass, "savedAt">) => {
    const next = [{ ...pass, savedAt: new Date().toISOString() }, ...readPasses().filter((p) => p.token !== pass.token)].slice(0, 12);
    try {
      window.localStorage.setItem(PASS_KEY, JSON.stringify(next));
    } catch {
      /* storage blocked — the link still works */
    }
    setPasses(next);
  }, []);

  const clearPasses = useCallback(() => {
    try {
      window.localStorage.removeItem(PASS_KEY);
    } catch {
      /* ignore */
    }
    setPasses([]);
  }, []);

  return { passes, savePass, clearPasses };
}

/** Normalised pointer position (-0.5 … 0.5) for 3D tilt effects. */
export function useTilt(enabled = true, max = 10) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const onMove = useCallback(
    (event: React.MouseEvent | React.TouchEvent) => {
      if (!enabled || !ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const point = "touches" in event ? event.touches[0] : event;
      if (!point) return;
      const px = (point.clientX - rect.left) / rect.width - 0.5;
      const py = (point.clientY - rect.top) / rect.height - 0.5;
      setTilt({ x: -py * max, y: px * max });
    },
    [enabled, max],
  );

  const onLeave = useCallback(() => setTilt({ x: 0, y: 0 }), []);

  return { ref, tilt, onMove, onLeave };
}
