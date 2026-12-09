"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, ExternalLink, Gift, Pencil, Plus, Sparkles, Trash2, X } from "lucide-react";
import { api, errorMessage } from "@/lib/api-client";
import { wishlistItemSchema, firstIssue } from "@/lib/validation";
import type { ParticipantView, WishlistItemDto } from "@/lib/types";
import { Button } from "@/components/ui/Button";

const emptyDraft = { title: "", note: "", url: "" };

/**
 * Optional wishlist. Guests can add, edit and delete ideas at any time — before
 * or after the draw. Only the person who drew them ever sees this list.
 */
export function WishlistEditor({
  token,
  items,
  onChange,
}: {
  token: string;
  items: WishlistItemDto[];
  onChange: (view: ParticipantView) => void;
}) {
  const reduce = useReducedMotion();
  const [draft, setDraft] = useState(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const reset = () => {
    setDraft(emptyDraft);
    setEditingId(null);
    setError(null);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = wishlistItemSchema.safeParse(draft);
    if (!parsed.success) {
      setError(firstIssue(parsed.error));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const payload = {
        title: parsed.data.title,
        note: parsed.data.note ?? "",
        url: parsed.data.url ?? "",
      };
      const view = editingId ? await api.updateWish(token, editingId, payload) : await api.addWish(token, payload);
      onChange(view);
      reset();
      if (!editingId) setOpen(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    setBusy(true);
    setError(null);
    try {
      onChange(await api.removeWish(token, id));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (item: WishlistItemDto) => {
    setEditingId(item.id);
    setDraft({ title: item.title, note: item.note ?? "", url: item.url ?? "" });
    setOpen(true);
  };

  const formVisible = open || editingId !== null;

  return (
    <div className="panel p-5 sm:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow mb-1.5 flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-gold-300" aria-hidden /> Optional
          </p>
          <h2 className="display text-xl leading-tight text-ivory-50 sm:text-3xl">Your wishlist</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-ivory-500">
            Only the person who drew you can read this — never the organiser, never anyone else.
          </p>
        </div>
        {!formVisible ? (
          <Button variant="outline" onClick={() => setOpen(true)} className="py-2.5! text-[0.66rem]">
            <Plus className="h-3.5 w-3.5" aria-hidden /> Add an idea
          </Button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-gold-400/22 px-6 py-10 text-center">
          <Gift className="mx-auto mb-3 h-5 w-5 text-gold-300/70" aria-hidden />
          <p className="display text-xl text-ivory-50">No ideas listed yet</p>
          <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-ivory-300/72">
            Leave it empty for a surprise, or drop a few hints — sizes, favourite colours, that thing you keep
            mentioning.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
            {items.map((item) => (
              <motion.li
                key={item.id}
                layout={!reduce}
                initial={{ opacity: 0, y: reduce ? 0 : 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.2 } }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="panel panel-hover group flex items-start gap-3 rounded-2xl! px-4 py-3.5"
              >
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gold-400/28 bg-pine-700/45">
                  <Gift className="h-3.5 w-3.5 text-gold-300" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-ivory-50">{item.title}</p>
                  {item.note ? <p className="mt-1 text-xs leading-relaxed text-ivory-300/72">{item.note}</p> : null}
                  {item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1 text-[0.68rem] uppercase tracking-[0.16em] text-gold-200/85 transition hover:text-gold-200"
                    >
                      View link <ExternalLink className="h-3 w-3" aria-hidden />
                    </a>
                  ) : null}
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    aria-label={`Edit ${item.title}`}
                    className="rounded-full p-2 text-ivory-500 transition hover:bg-white/10 hover:text-gold-200"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => void remove(item.id)}
                    disabled={busy}
                    aria-label={`Delete ${item.title}`}
                    className="rounded-full p-2 text-ivory-500 transition hover:bg-wine-700/40 hover:text-ivory-50 disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      <AnimatePresence>
        {formVisible ? (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            onSubmit={submit}
            className="overflow-hidden"
          >
            <div className="mt-5 space-y-4 rounded-3xl border border-gold-400/22 bg-night-950/45 p-5">
              <div>
                <label className="field-label" htmlFor="wish-title">
                  Gift idea
                </label>
                <input
                  id="wish-title"
                  className="field"
                  placeholder="e.g. A good pepper mill"
                  value={draft.title}
                  maxLength={80}
                  onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="wish-note">
                  A short note (optional)
                </label>
                <input
                  id="wish-note"
                  className="field"
                  placeholder="e.g. I cook a lot, anything brass or wood"
                  value={draft.note}
                  maxLength={280}
                  onChange={(event) => setDraft({ ...draft, note: event.target.value })}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="wish-url">
                  Product link (optional)
                </label>
                <input
                  id="wish-url"
                  className="field"
                  placeholder="https://…"
                  value={draft.url}
                  inputMode="url"
                  onChange={(event) => setDraft({ ...draft, url: event.target.value })}
                />
              </div>

              {error ? (
                <p role="alert" className="rounded-2xl border border-wine-500/40 bg-wine-700/25 px-4 py-2.5 text-sm text-ivory-100">
                  {error}
                </p>
              ) : null}

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <Button type="submit" loading={busy} className="sm:flex-1">
                  {editingId ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden /> Save changes
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" aria-hidden /> Add to wishlist
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="quiet"
                  disabled={busy}
                  onClick={() => {
                    reset();
                    setOpen(false);
                  }}
                  className="sm:flex-1"
                >
                  <X className="h-3.5 w-3.5" aria-hidden /> Cancel
                </Button>
              </div>
            </div>
          </motion.form>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
