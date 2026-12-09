"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Ticket } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";

/** Turns a pasted invite link or code into the group's join route. */
function extractCode(value: string): string | null {
  const raw = value.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    const match = url.pathname.match(/\/join\/([^/?#]+)/i);
    if (match) return decodeURIComponent(match[1]);
    const codeParam = url.searchParams.get("code");
    if (codeParam) return codeParam;
    return null;
  } catch {
    const cleaned = raw.replace(/^.*\/join\//i, "").split(/[/?#\s]/)[0];
    return cleaned ? cleaned.toUpperCase() : null;
  }
}

export function JoinDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const code = extractCode(value);
    if (!code) {
      setError("Paste your invite link, or type the code from it (e.g. FIR-7K4M2Q).");
      return;
    }
    onClose();
    setValue("");
    setError(null);
    router.push(`/join/${encodeURIComponent(code)}`);
  };

  return (
    <Dialog open={open} onClose={onClose} eyebrow="Step inside" title="Join a group" maxWidth="max-w-md">
      <form onSubmit={submit} className="space-y-5">
        <div>
          <label className="field-label" htmlFor="invite">
            Invite link or code
          </label>
          <div className="relative">
            <Ticket className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-300/70" aria-hidden />
            <input
              id="invite"
              className="field pl-10"
              placeholder="https://…/join/FIR-7K4M2Q"
              value={value}
              autoComplete="off"
              onChange={(event) => {
                setValue(event.target.value);
                setError(null);
              }}
              autoFocus
            />
          </div>
        </div>

        {error ? (
          <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="text-xs text-wine-500">
            {error}
          </motion.p>
        ) : null}

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="submit" fullWidth>
            Continue <ArrowRight className="h-4 w-4" aria-hidden />
          </Button>
          <Button type="button" variant="quiet" onClick={onClose} fullWidth>
            Cancel
          </Button>
        </div>

        <p className="text-[0.72rem] leading-relaxed text-ivory-500">
          No account, no password, no email. You'll get one private link — keep it safe, it's how you see your match.
        </p>
      </form>
    </Dialog>
  );
}
