import { ApiError } from "../http";
import { store } from "../store";
import { getParticipantView } from "./participant-service";
import type { ParticipantView } from "@/lib/types";
import type { WishlistItemInput } from "@/lib/validation";

/**
 * Wishlist service.
 *
 * Privacy rules enforced here:
 *  - a participant can only ever touch their own items (token + participantId
 *    are checked on every write),
 *  - nobody else reads a wishlist through this service; the only read path is
 *    the reveal, which loads the *recipient's* list for their Secret Santa.
 */

async function requireParticipant(token: string) {
  const participant = await store.getParticipantByToken(token);
  if (!participant) {
    throw new ApiError(404, "participant_not_found", "This private link is not valid (or its group has expired).");
  }
  return participant;
}

function clean(input: WishlistItemInput) {
  return {
    title: input.title.trim().replace(/\s+/g, " "),
    note: input.note?.trim() ? input.note.trim() : null,
    url: input.url?.trim() ? input.url.trim() : null,
  };
}

export async function addWishlistItem(token: string, input: WishlistItemInput): Promise<ParticipantView> {
  const participant = await requireParticipant(token);
  await store.createWishlistItem({ participantId: participant.id, ...clean(input) });
  return getParticipantView(token);
}

export async function updateWishlistItem(
  token: string,
  itemId: string,
  input: WishlistItemInput,
): Promise<ParticipantView> {
  const participant = await requireParticipant(token);
  const updated = await store.updateWishlistItem(itemId, participant.id, clean(input));
  if (!updated) throw new ApiError(404, "item_not_found", "That gift idea could not be found.");
  return getParticipantView(token);
}

export async function removeWishlistItem(token: string, itemId: string): Promise<ParticipantView> {
  const participant = await requireParticipant(token);
  const removed = await store.deleteWishlistItem(itemId, participant.id);
  if (!removed) throw new ApiError(404, "item_not_found", "That gift idea could not be found.");
  return getParticipantView(token);
}
