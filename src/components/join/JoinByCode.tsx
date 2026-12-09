"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Ticket } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function JoinByCode() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const raw = value.trim();
    if (!raw) {
      setError("Enter the invite code or paste the full invite link.");
      return;
    }
    let code = raw.toUpperCase();
    try {
      const url = new URL(raw);
      const match = url.pathname.match(/\/join\/([^/?#]+)/i);
      if (!match) {
        setError("That link doesn't look like a Secret Santa invite.");
        return;
      }
      code = decodeURIComponent(match[1]).toUpperCase();
    } catch {
      code = raw.replace(/^.*\/join\//i, "").split(/[/?#\s]/)[0].toUpperCase();
    }
    router.push(`/join/${encodeURIComponent(code)}`);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
      <p className="eyebrow mb-4">Step inside</p>
      <h1 className="display text-[clamp(2.1rem,9vw,3rem)] leading-[1.02] text-ivory-50 sm:text-[clamp(2.6rem,8vw,4.2rem)]">
        Join a <span className="gold-text italic">group</span>
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-ivory-300/78 sm:text-base">
        Paste the invite link someone sent you, or type the group code printed on it — it looks like{" "}
        <span className="font-mono text-gold-200">FIR-7K4M2Q</span>.
      </p>

      <form onSubmit={submit} className="panel mt-7 p-5 sm:mt-9 sm:p-8">
        <label className="field-label" htmlFor="code">
          Invite link or code
        </label>
        <div className="relative">
          <Ticket className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-300/70" aria-hidden />
          <input
            id="code"
            className="field pl-10"
            placeholder="https://…/join/FIR-7K4M2Q"
            value={value}
            autoComplete="off"
            onChange={(event) => {
              setValue(event.target.value);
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

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button type="submit" className="w-full px-7 py-4 sm:w-auto">
            Find my group <ArrowRight className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      </form>
    </motion.div>
  );
}
