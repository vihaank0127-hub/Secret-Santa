import { zonedTimeToIso, isValidTimeZone } from "@/lib/datetime";
import { normaliseName, type CreateGroupInput } from "@/lib/validation";
import { ApiError } from "../http";
import { newGroupCode, newToken } from "../crypto";
import { store } from "../store";
import { toGroupSummary, toOrganiserView } from "./views";
import type { CreateGroupResult, OrganiserView } from "@/lib/types";
import type { GroupRecord, ParticipantRecord } from "../store/types";

/**
 * Group service — creating groups and reading the organiser's view.
 * Every function here talks to the store interface only.
 */

/** The organiser's own participant record, when they chose to play too. */
export async function organiserPlayerOf(group: GroupRecord): Promise<ParticipantRecord | null> {
  if (!group.organiserParticipantId) return null;
  return store.getParticipantById(group.organiserParticipantId);
}

export async function createGroup(input: CreateGroupInput): Promise<CreateGroupResult> {
  const eventAt = zonedTimeToIso(input.eventLocal, input.timezone);
  if (!eventAt || !isValidTimeZone(input.timezone)) {
    throw new ApiError(400, "invalid_date", "That date or timezone could not be understood.");
  }

  const year = new Date(eventAt).getUTCFullYear();
  if (year < 2000 || year > 2200) {
    throw new ApiError(400, "invalid_date", "Please choose a realistic exchange date.");
  }

  const organiserToken = newToken();
  const code = await newGroupCode((candidate) => store.groupCodeExists(candidate));

  let group = await store.createGroup({
    code,
    name: input.groupName,
    organiserName: input.organiserName,
    organiserToken,
    organiserParticipantId: null,
    eventAt,
    timezone: input.timezone,
    location: input.location?.trim() ? input.location.trim() : null,
  });

  // The organiser can play too: they become an ordinary participant (with
  // their own private player link) while keeping their organiser link. The
  // privacy walls are unchanged — the organiser dashboard still never shows
  // a single pairing, not even the organiser's own.
  let player: CreateGroupResult["player"] = null;
  if (input.organiserPlays) {
    const playerName = input.organiserName.trim().replace(/\s+/g, " ");
    const participant = await store.createParticipant({
      groupId: group.id,
      name: playerName,
      nameKey: normaliseName(playerName),
      token: newToken(),
    });
    group = (await store.setOrganiserParticipant(group.id, participant.id)) ?? group;
    player = { token: participant.token, url: `/s/${participant.token}`, name: participant.name };
  }

  return {
    group: toGroupSummary(group, player ? 1 : 0),
    organiserToken,
    inviteUrl: `/join/${group.code}`,
    organiserUrl: `/organiser/${organiserToken}`,
    player,
  };
}

export async function getPublicGroup(code: string) {
  const group = await store.getGroupByCode(code);
  if (!group) throw new ApiError(404, "group_not_found", "We couldn't find that group. Check the invite code.");
  const participants = await store.listParticipants(group.id);
  return toGroupSummary(group, participants.length);
}

export async function getOrganiserView(token: string): Promise<OrganiserView> {
  const group = await store.getGroupByOrganiserToken(token);
  if (!group) {
    throw new ApiError(404, "organiser_not_found", "This organiser link is not valid (or its group has expired).");
  }
  const participants = await store.listParticipants(group.id);
  const player = await organiserPlayerOf(group);
  return toOrganiserView(group, participants, player);
}

export async function removeParticipant(organiserToken: string, participantId: string): Promise<OrganiserView> {
  const group = await store.getGroupByOrganiserToken(organiserToken);
  if (!group) throw new ApiError(404, "organiser_not_found", "Organiser link not recognised.");
  if (group.drawnAt) throw new ApiError(409, "draw_locked", "The draw has started — the participant list is locked.");

  const participant = await store.getParticipantById(participantId);
  if (!participant || participant.groupId !== group.id) {
    throw new ApiError(404, "participant_not_found", "That participant is no longer in this group.");
  }
  if (group.organiserParticipantId === participantId) {
    throw new ApiError(409, "organiser_is_player", "That's you — the organiser can't be removed from your own group.");
  }

  await store.deleteParticipant(participantId);
  const participants = await store.listParticipants(group.id);
  const player = await organiserPlayerOf(group);
  return toOrganiserView(group, participants, player);
}

/** Exposed so the join flow can reuse the exact same duplicate rule. */
export function duplicateNameKey(name: string): string {
  return normaliseName(name);
}
