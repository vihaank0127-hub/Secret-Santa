import { newId } from "../crypto";
import type {
  AssignmentRecord,
  CreateGroupRecord,
  CreateParticipantRecord,
  CreateWishlistItemRecord,
  GroupRecord,
  ParticipantRecord,
  SecretSantaStore,
  WishlistItemRecord,
} from "./types";

/**
 * EPHEMERAL in-memory driver.
 *
 * ⚠️  This is NOT a database. Groups live in the Node process only: they are
 * lost on every restart / redeploy and are not shared between serverless
 * instances. It exists so the whole product is fully clickable today and so the
 * Postgres driver can be verified against identical behaviour.
 *
 * Replace with `createPostgresStore()` (docs/DATABASE_INTEGRATION.md) once the
 * Vercel database is provisioned — no other file needs to change.
 */
export function createMemoryStore(): SecretSantaStore {
  const groups = new Map<string, GroupRecord>();
  const participants = new Map<string, ParticipantRecord>();
  const assignments = new Map<string, AssignmentRecord>();
  const wishlistItems = new Map<string, WishlistItemRecord>();

  const now = () => new Date().toISOString();

  return {
    driver: "memory",
    persistent: false,

    async groupCodeExists(code) {
      const needle = code.toUpperCase();
      return [...groups.values()].some((group) => group.code === needle);
    },

    async createGroup(input: CreateGroupRecord) {
      const record: GroupRecord = { ...input, id: newId(), createdAt: now(), drawnAt: null };
      groups.set(record.id, record);
      return record;
    },

    async getGroupById(id) {
      return groups.get(id) ?? null;
    },

    async getGroupByCode(code) {
      const needle = code.trim().toUpperCase();
      return [...groups.values()].find((group) => group.code === needle) ?? null;
    },

    async getGroupByOrganiserToken(token) {
      return [...groups.values()].find((group) => group.organiserToken === token) ?? null;
    },

    async markGroupDrawn(groupId, drawnAt) {
      const group = groups.get(groupId);
      if (!group || group.drawnAt) return group ?? null;
      const updated = { ...group, drawnAt };
      groups.set(groupId, updated);
      return updated;
    },

    async setOrganiserParticipant(groupId, participantId) {
      const group = groups.get(groupId);
      if (!group) return null;
      const updated = { ...group, organiserParticipantId: participantId };
      groups.set(groupId, updated);
      return updated;
    },

    async createParticipant(input: CreateParticipantRecord) {
      const record: ParticipantRecord = { ...input, id: newId(), joinedAt: now(), revealedAt: null };
      participants.set(record.id, record);
      return record;
    },

    async listParticipants(groupId) {
      return [...participants.values()]
        .filter((participant) => participant.groupId === groupId)
        .sort((a, b) => a.joinedAt.localeCompare(b.joinedAt));
    },

    async getParticipantById(id) {
      return participants.get(id) ?? null;
    },

    async getParticipantByToken(token) {
      return [...participants.values()].find((participant) => participant.token === token) ?? null;
    },

    async deleteParticipant(id) {
      participants.delete(id);
      for (const item of [...wishlistItems.values()]) {
        if (item.participantId === id) wishlistItems.delete(item.id);
      }
    },

    async markRevealed(participantId, revealedAt) {
      const participant = participants.get(participantId);
      if (!participant) return null;
      const updated = { ...participant, revealedAt: participant.revealedAt ?? revealedAt };
      participants.set(participantId, updated);
      return updated;
    },

    async createAssignments(rows) {
      for (const row of rows) {
        const record: AssignmentRecord = { ...row, id: newId(), createdAt: now() };
        assignments.set(record.id, record);
      }
    },

    async listAssignments(groupId) {
      return [...assignments.values()].filter((assignment) => assignment.groupId === groupId);
    },

    async getAssignmentForGiver(giverId) {
      return [...assignments.values()].find((assignment) => assignment.giverId === giverId) ?? null;
    },

    async createWishlistItem(input: CreateWishlistItemRecord) {
      const timestamp = now();
      const record: WishlistItemRecord = {
        ...input,
        id: newId(),
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      wishlistItems.set(record.id, record);
      return record;
    },

    async updateWishlistItem(id, participantId, patch) {
      const existing = wishlistItems.get(id);
      if (!existing || existing.participantId !== participantId) return null;
      const updated: WishlistItemRecord = { ...existing, ...patch, updatedAt: now() };
      wishlistItems.set(id, updated);
      return updated;
    },

    async deleteWishlistItem(id, participantId) {
      const existing = wishlistItems.get(id);
      if (!existing || existing.participantId !== participantId) return false;
      wishlistItems.delete(id);
      return true;
    },

    async listWishlist(participantId) {
      return [...wishlistItems.values()]
        .filter((item) => item.participantId === participantId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },
  };
}
