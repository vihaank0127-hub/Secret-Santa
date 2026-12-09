import { z } from "zod";

/**
 * Validation shared by the browser forms and the API routes: the client uses
 * these schemas for instant feedback, the server re-runs them on every request
 * so nothing unvalidated ever reaches the store.
 */

const trimmed = (min: number, max: number, label: string) =>
  z
    .string({ message: `${label} is required` })
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be under ${max} characters`);

export const createGroupSchema = z.object({
  organiserName: trimmed(2, 60, "Organiser name"),
  groupName: trimmed(2, 60, "Group name"),
  eventLocal: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Pick a valid date and time"),
  timezone: trimmed(1, 64, "Timezone"),
  location: z.string().trim().max(120, "Location must be under 120 characters").optional().or(z.literal("")),
  /** When true, the organiser joins the draw as a player too. */
  organiserPlays: z.boolean().optional(),
});

export const joinGroupSchema = z.object({
  name: trimmed(2, 60, "Your name"),
});

export const wishlistItemSchema = z.object({
  title: trimmed(2, 80, "Gift idea"),
  note: z.string().trim().max(280, "Keep the note under 280 characters").optional().or(z.literal("")),
  url: z.string().trim().max(600).optional().or(z.literal("")).refine(
    (value) => {
      if (!value) return true;
      try {
        const parsed = new URL(value);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "That link doesn't look right (use a full https:// URL)" },
  ),
});

export type CreateGroupInput = z.infer<typeof createGroupSchema>;
export type JoinGroupInput = z.infer<typeof joinGroupSchema>;
export type WishlistItemInput = z.infer<typeof wishlistItemSchema>;

export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Please check the form";
}

/** Duplicate-name guard: case / punctuation / spacing insensitive. */
export function normaliseName(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
