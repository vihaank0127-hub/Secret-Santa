import { normaliseName } from "@/lib/validation";
import { ApiError } from "../http";
import { newToken } from "../crypto";
import { store } from "../store";
import { toGroupSummary, toParticipantView, toRevealDto } from "./views";
import type { JoinGroupResult, ParticipantView } from "@/lib/types";

/**
 * Participant service — joining with an invite code, the private dashboard view
 * and the one-way reveal of a single assignment.
 */

export async function joinGroup(code: string, rawName: string): Promise<JoinGroupResult> {
  const group = await store.getGroupByCode(code);
  if (!group) {
    throw new ApiError(404, "group_not_found", "We couldn't find that group. Check the invite code.");
  }
  if (group.drawnAt) {
    throw new ApiError(409, "draw_started", "The Secret Santa draw has already started, so this group is closed.");
  }

  const name = rawName.trim().replace(/\s+/g, " ");
  const nameKey = normaliseName(name);
  if (nameKey.length < 2) throw new ApiError(400, "invalid_name", "Please enter your full name.");

  const participants = await store.listParticipants(group.id);
  if (participants.some((participant) => participant.nameKey === nameKey)) {
    throw new ApiError(409, "duplicate_name", `${name} has already joined this group.`);
  }

  const token = newToken();
  const participant = await store.createParticipant({ groupId: group.id, name, nameKey, token });
  const updatedCount = participants.length + 1;

  return {
    participantToken: token,
    participantUrl: `/s/${token}`,
    group: toGroupSummary(group, updatedCount),
    name: participant.name,
  };
}

async function loadPrivateContext(token: string) {
  const participant = await store.getParticipantByToken(token);
  if (!participant) {
    throw new ApiError(404, "participant_not_found", "This private link is not valid (or its group has expired).");
  }
  const group = await store.getGroupById(participant.groupId);
  if (!group) throw new ApiError(404, "group_not_found", "This group no longer exists.");
  return { participant, group };
}

/**
 * The GET view never contains an assignment until the participant has
 * explicitly revealed it — nothing about other people is ever leaked.
 */
export async function getParticipantView(token: string): Promise<ParticipantView> {
  const { participant, group } = await loadPrivateContext(token);
  const wishlist = await store.listWishlist(participant.id);
  const participants = await store.listParticipants(group.id);

  let reveal = null;
  if (group.drawnAt && participant.revealedAt) {
    const assignment = await store.getAssignmentForGiver(participant.id);
    if (assignment) {
      const receiver = await store.getParticipantById(assignment.receiverId);
      if (receiver) {
        const receiverWishlist = await store.listWishlist(receiver.id);
        reveal = toRevealDto(receiver, receiverWishlist, participant.revealedAt);
      }
    }
  }

  const view = toParticipantView(group, participant, reveal, wishlist);
  view.group.participantCount = participants.length;
  return view;
}

/** POST reveal: records the moment and returns exactly one assignment. */
export async function revealAssignment(token: string): Promise<ParticipantView> {
  const { participant, group } = await loadPrivateContext(token);

  if (!group.drawnAt) {
    throw new ApiError(409, "not_drawn_yet", "The organiser hasn't started the draw yet.");
  }

  const assignment = await store.getAssignmentForGiver(participant.id);
  if (!assignment) {
    throw new ApiError(409, "no_assignment", "You weren't included in this draw. Ask the organiser to check the group.");
  }

  const receiver = await store.getParticipantById(assignment.receiverId);
  if (!receiver) throw new ApiError(409, "no_assignment", "Your matched participant is no longer in the group.");

  const revealed = await store.markRevealed(participant.id, new Date().toISOString());
  const receiverWishlist = await store.listWishlist(receiver.id);
  const wishlist = await store.listWishlist(participant.id);
  const participants = await store.listParticipants(group.id);

  const view = toParticipantView(
    group,
    revealed ?? participant,
    toRevealDto(receiver, receiverWishlist, (revealed ?? participant).revealedAt ?? new Date().toISOString()),
    wishlist,
  );
  view.group.participantCount = participants.length;
  return view;
}
