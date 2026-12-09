/**
 * Shared contract types.
 *
 * These describe the exact JSON shapes that travel between the API routes and
 * the client components. They are deliberately *views*, not storage records:
 * private data (access tokens, assignments) is only ever included in the
 * payload that belongs to the person who owns it.
 */

export type StorageDriver = "memory" | "postgres";

export type StorageInfo = {
  driver: StorageDriver;
  persistent: boolean;
  label: string;
  notice: string;
};

/** Public, non-sensitive group information (safe for the join page). */
export type GroupSummary = {
  code: string;
  name: string;
  organiserName: string;
  eventAt: string; // ISO instant
  timezone: string; // IANA zone the exchange happens in
  location: string | null;
  participantCount: number;
  drawn: boolean;
  joinOpen: boolean;
  /** True when the organiser is also in the hat as a player. */
  organiserPlays: boolean;
};

export type ParticipantSummary = {
  id: string;
  name: string;
  joinedAt: string;
};

/**
 * The organiser's own player entry, when they chose to play too.
 * This is the organiser's *own* private token, so including it here is safe —
 * it reveals only their own match, through their player page.
 */
export type OrganiserPlayerView = {
  id: string;
  name: string;
  token: string;
  url: string;
  revealed: boolean;
};

/** Returned to the organiser only. Never contains assignments or wishlists. */
export type OrganiserView = {
  group: GroupSummary;
  organiserName: string;
  participants: ParticipantSummary[];
  drawn: boolean;
  drawnAt: string | null;
  player: OrganiserPlayerView | null;
};

export type WishlistItemDto = {
  id: string;
  title: string;
  note: string | null;
  url: string | null;
  updatedAt: string;
};

/** The recipient's wishlist — only ever sent to that person's Secret Santa. */
export type RevealDto = {
  recipientName: string;
  wishlist: WishlistItemDto[];
  revealedAt: string;
};

/** Returned to a participant only, using their private token. */
export type ParticipantView = {
  group: GroupSummary;
  you: {
    id: string;
    name: string;
    token: string;
    joinedAt: string;
  };
  drawn: boolean;
  revealed: boolean;
  reveal: RevealDto | null;
  wishlist: WishlistItemDto[];
};

export type CreateGroupResult = {
  group: GroupSummary;
  organiserToken: string;
  inviteUrl: string;
  organiserUrl: string;
  /** Present only when the organiser chose to play as well. */
  player: { token: string; url: string; name: string } | null;
};

export type JoinGroupResult = {
  participantToken: string;
  participantUrl: string;
  group: GroupSummary;
  name: string;
};
