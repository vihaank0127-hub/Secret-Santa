"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { Check, Copy, Link2, MessageCircle } from "lucide-react";
import { absoluteUrl } from "@/lib/api-client";
import { useCopy } from "@/lib/hooks";
import { Button } from "./ui/Button";

/**
 * Invitation link card: copy + WhatsApp share.
 * The WhatsApp message is built from the invite path only — it never contains a
 * private organiser or participant token.
 */
export function ShareLinks({
  path,
  groupName,
  eventLabel,
  compact = false,
}: {
  path: string;
  groupName: string;
  eventLabel: string;
  compact?: boolean;
}) {
  const { copy, copied } = useCopy();
  const url = useMemo(() => absoluteUrl(path), [path]);
  const whatsapp = useMemo(() => {
    const message = `You're invited to ${groupName} — our Secret Santa gift exchange on ${eventLabel}.\nJoin here (no account needed): ${url}`;
    return `https://wa.me/?text=${encodeURIComponent(message)}`;
  }, [groupName, eventLabel, url]);

  return (
    <div className={`panel panel-deep ${compact ? "p-4 sm:p-5" : "p-4 sm:p-7"}`}>
      <div className="mb-3 flex items-center gap-2">
        <Link2 className="h-3.5 w-3.5 text-gold-300" aria-hidden />
        <p className="eyebrow">Invitation link</p>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="min-w-0 flex-1 rounded-2xl border border-gold-400/20 bg-night-950/60 px-4 py-3">
          <p className="truncate font-mono text-[0.7rem] text-gold-200/90 sm:text-sm" title={url}>
            {url}
          </p>
        </div>

        <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <Button
            variant={copied ? "gold" : "outline"}
            onClick={() => void copy(url)}
            aria-label="Copy invitation link"
            className="w-full px-5 sm:w-auto"
          >
            {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
            {copied ? "Copied" : "Copy link"}
          </Button>

          <motion.a
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-quiet w-full sm:w-auto"
            aria-label="Share invitation on WhatsApp"
          >
            <MessageCircle className="h-4 w-4 text-gold-300" aria-hidden />
            WhatsApp
          </motion.a>
        </div>
      </div>

      <p className="mt-3 text-[0.72rem] leading-relaxed text-ivory-500">
        Anyone with this link can join until you start the draw. Keep your organiser link private.
      </p>
    </div>
  );
}
