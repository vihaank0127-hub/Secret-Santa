import type {
  GroupSummary,
  OrganiserView,
  ParticipantSummary,
  ParticipantView,
  RevealDto,
  WishlistItemDto,
} from "@/lib/types";
import type { GroupRecord, ParticipantRecord, WishlistItemRecord } from "../store/types";

/** Record -> public DTO mapping. Private fields are stripped here by design. */

export function toGroupSummary(group: GroupRecord, participantCount: number): GroupSummary {
  return {
    code: group.code,
    name: group.name,
    organiserName: group.organiserName,
    eventAt: group.eventAt,
    timezone: group.timezone,
    location: group.location,
    participantCount,
    drawn: Boolean(group.drawnAt),
    joinOpen: !group.drawnAt,
    organiserPlays: Boolean(group.organiserParticipantId),
  };
}

export function toParticipantSummary(participant: ParticipantRecord): ParticipantSummary {
  return {
    id: participant.id,
    name: participant.name,
    joinedAt: participant.joinedAt,
  };
}

export function toWishlistDto(items: readonly WishlistItemRecord[]): WishlistItemDto[] {
  return items.map((item) => ({
    id: item.id,
    title: item.title,
    note: item.note,
    url: item.url,
    updatedAt: item.updatedAt,
  }));
}

export function toRevealDto(
  receiver: ParticipantRecord,
  wishlist: readonly WishlistItemRecord[],
  revealedAt: string,
): RevealDto {
  return {
    recipientName: receiver.name,
    wishlist: toWishlistDto(wishlist),
    revealedAt,
  };
}

export function toOrganiserView(
  group: GroupRecord,
  participants: readonly ParticipantRecord[],
  organiserPlayer: ParticipantRecord | null = null,
): OrganiserView {
  // Assignments and wishlists are intentionally absent from this shape.
  // The organiser's *own* player token is included only when they play too —
  // it exposes nobody else's match.
  return {
    group: toGroupSummary(group, participants.length),
    organiserName: group.organiserName,
    participants: participants.map(toParticipantSummary),
    drawn: Boolean(group.drawnAt),
    drawnAt: group.drawnAt,
    player: organiserPlayer
      ? {
          id: organiserPlayer.id,
          name: organiserPlayer.name,
          token: organiserPlayer.token,
          url: `/s/${organiserPlayer.token}`,
          revealed: Boolean(organiserPlayer.revealedAt),
        }
      : null,
  };
}

export function toParticipantView(
  group: GroupRecord,
  you: ParticipantRecord,
  reveal: RevealDto | null,
  wishlist: readonly WishlistItemRecord[],
): ParticipantView {
  return {
    group: toGroupSummary(group, 0),
    you: {
      id: you.id,
      name: you.name,
      token: you.token,
      joinedAt: you.joinedAt,
    },
    drawn: Boolean(group.drawnAt),
    revealed: Boolean(you.revealedAt),
    reveal,
    wishlist: toWishlistDto(wishlist),
  };
}
