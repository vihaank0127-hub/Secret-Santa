import { ApiError } from "../http";
import { secureShuffle } from "../crypto";
import { assertValidAssignments, createAssignments } from "../assignment";
import { store } from "../store";
import { organiserPlayerOf } from "./group-service";
import { toOrganiserView } from "./views";
import type { OrganiserView } from "@/lib/types";

export type DrawResult = {
  view: OrganiserView;
  /**
   * A server-generated random ordering of the participant names, used purely to
   * drive the card-shuffling animation. It carries no pairing information, so
   * the animation can never leak who drew whom.
   */
  shuffle: string[];
};

/**
 * The draw itself: server-side, cryptographically random, exactly once.
 */
export async function startDraw(organiserToken: string): Promise<DrawResult> {
  const group = await store.getGroupByOrganiserToken(organiserToken);
  if (!group) throw new ApiError(404, "organiser_not_found", "Organiser link not recognised.");
  if (group.drawnAt) throw new ApiError(409, "already_drawn", "The draw has already happened for this group.");

  const participants = await store.listParticipants(group.id);
  if (participants.length < 2) {
    throw new ApiError(409, "not_enough_participants", "You need at least two participants before drawing names.");
  }

  const ids = participants.map((participant) => participant.id);
  const assignments = createAssignments(ids);
  assertValidAssignments(ids, assignments);

  await store.createAssignments(assignments.map(({ giverId, receiverId }) => ({ groupId: group.id, giverId, receiverId })));
  const drawn = await store.markGroupDrawn(group.id, new Date().toISOString());
  if (!drawn) throw new ApiError(409, "already_drawn", "The draw has already happened for this group.");

  const player = await organiserPlayerOf(drawn);
  return {
    view: toOrganiserView(drawn, participants, player),
    shuffle: secureShuffle(participants.map((participant) => participant.name)),
  };
}
