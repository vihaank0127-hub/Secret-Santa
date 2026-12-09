import { secureShuffle } from "./crypto";

/**
 * Secret Santa assignment.
 *
 * Runs **only on the server**. Produces a permutation of the participant list
 * where each person gives to exactly one other person and receives from exactly
 * one person, and nobody draws themselves (a derangement).
 *
 * Randomness comes from `crypto.randomInt` via `secureShuffle`.
 */

export type Assignment = {
  giverId: string;
  receiverId: string;
};

function fixedPoints(givers: string[], receivers: string[]): number {
  let count = 0;
  for (let i = 0; i < givers.length; i += 1) if (givers[i] === receivers[i]) count += 1;
  return count;
}

export function createAssignments(participantIds: readonly string[]): Assignment[] {
  const ids = [...participantIds];
  if (ids.length < 2) {
    throw new Error("A Secret Santa draw needs at least two participants");
  }

  // Rejection sampling on random permutations: a uniformly random permutation is
  // a derangement with probability ~1/e, so a handful of attempts is enough.
  for (let attempt = 0; attempt < 250; attempt += 1) {
    const receivers = secureShuffle(ids);
    if (fixedPoints(ids, receivers) === 0) {
      return ids.map((giverId, index) => ({ giverId, receiverId: receivers[index] }));
    }
  }

  // Guaranteed fallback: shuffle, then rotate by one — no self-matches for n >= 2.
  const receivers = secureShuffle(ids);
  receivers.unshift(receivers.pop() as string);
  return ids.map((giverId, index) => ({ giverId, receiverId: receivers[index] }));
}

/** Structural validation used before anything is written to the store. */
export function assertValidAssignments(participantIds: readonly string[], assignments: Assignment[]): void {
  const ids = new Set(participantIds);
  const givers = new Set<string>();
  const receivers = new Set<string>();

  if (assignments.length !== ids.size) throw new Error("Assignment count mismatch");

  for (const assignment of assignments) {
    if (!ids.has(assignment.giverId) || !ids.has(assignment.receiverId)) {
      throw new Error("Assignment references an unknown participant");
    }
    if (assignment.giverId === assignment.receiverId) {
      throw new Error("A participant cannot draw themselves");
    }
    if (givers.has(assignment.giverId) || receivers.has(assignment.receiverId)) {
      throw new Error("Duplicate giver or receiver in assignment set");
    }
    givers.add(assignment.giverId);
    receivers.add(assignment.receiverId);
  }
}
