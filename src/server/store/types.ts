/**
 * Storage records.
 *
 * These mirror the tables that will live in the Vercel Postgres database one
 * for one (see docs/DATABASE_INTEGRATION.md), so swapping the memory driver for
 * a Drizzle/Postgres driver does not require touching a single service or route.
 */

export type GroupRecord = {
  id: string;
  code: string;
  name: string;
  organiserName: string;
  organiserToken: string;
  /** Participant id of the organiser when they play too; null when they only host. */
  organiserParticipantId: string | null;
  eventAt: string; // ISO instant
  timezone: string; // IANA zone
  location: string | null;
  drawnAt: string | null;
  createdAt: string;
};

export type ParticipantRecord = {
  id: string;
  groupId: string;
  name: string;
  nameKey: string; // normalised, used for the duplicate guard
  token: string;
  joinedAt: string;
  revealedAt: string | null;
};

export type AssignmentRecord = {
  id: string;
  groupId: string;
  giverId: string;
  receiverId: string;
  createdAt: string;
};

export type WishlistItemRecord = {
  id: string;
  participantId: string;
  title: string;
  note: string | null;
  url: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateGroupRecord = Omit<GroupRecord, "id" | "createdAt" | "drawnAt">;
export type CreateParticipantRecord = Omit<ParticipantRecord, "id" | "joinedAt" | "revealedAt">;
export type CreateWishlistItemRecord = Omit<WishlistItemRecord, "id" | "createdAt" | "updatedAt">;

/**
 * The single seam between the application and its data.
 * Every method is async so a network-backed (Postgres) driver can be dropped in
 * without changing any caller.
 */
export interface SecretSantaStore {
  readonly driver: "memory" | "postgres";
  readonly persistent: boolean;

  // groups
  groupCodeExists(code: string): Promise<boolean>;
  createGroup(input: CreateGroupRecord): Promise<GroupRecord>;
  getGroupById(id: string): Promise<GroupRecord | null>;
  getGroupByCode(code: string): Promise<GroupRecord | null>;
  getGroupByOrganiserToken(token: string): Promise<GroupRecord | null>;
  markGroupDrawn(groupId: string, drawnAt: string): Promise<GroupRecord | null>;
  /** Links the organiser's own participant record to the group (organiser plays too). */
  setOrganiserParticipant(groupId: string, participantId: string): Promise<GroupRecord | null>;

  // participants
  createParticipant(input: CreateParticipantRecord): Promise<ParticipantRecord>;
  listParticipants(groupId: string): Promise<ParticipantRecord[]>;
  getParticipantById(id: string): Promise<ParticipantRecord | null>;
  getParticipantByToken(token: string): Promise<ParticipantRecord | null>;
  deleteParticipant(id: string): Promise<void>;
  markRevealed(participantId: string, revealedAt: string): Promise<ParticipantRecord | null>;

  // assignments
  createAssignments(rows: Omit<AssignmentRecord, "id" | "createdAt">[]): Promise<void>;
  listAssignments(groupId: string): Promise<AssignmentRecord[]>;
  getAssignmentForGiver(giverId: string): Promise<AssignmentRecord | null>;

  // wishlist
  createWishlistItem(input: CreateWishlistItemRecord): Promise<WishlistItemRecord>;
  updateWishlistItem(
    id: string,
    participantId: string,
    patch: { title: string; note: string | null; url: string | null },
  ): Promise<WishlistItemRecord | null>;
  deleteWishlistItem(id: string, participantId: string): Promise<boolean>;
  listWishlist(participantId: string): Promise<WishlistItemRecord[]>;
}
