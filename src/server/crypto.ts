import { randomBytes, randomInt, randomUUID } from "node:crypto";

/**
 * All identifiers and secrets are produced with Node's cryptographically
 * secure random generator — never Math.random().
 */

export function newId(): string {
  return randomUUID();
}

/** Private access token used in organiser / participant URLs. */
export function newToken(): string {
  return randomBytes(24).toString("base64url");
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous characters

/** Short, human-friendly invite code, e.g. "FIR-7K4M2Q". */
export async function newGroupCode(existing: (code: string) => Promise<boolean>): Promise<string> {
  const words = ["FIR", "HOLLY", "IVY", "NOEL", "STAR", "MISTLE", "CAROL", "EMBER", "FROST", "GILT"];
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const word = words[secureInt(0, words.length)];
    let suffix = "";
    for (let i = 0; i < 5; i += 1) suffix += CODE_ALPHABET[secureInt(0, CODE_ALPHABET.length)];
    const code = `${word}-${suffix}`;
    if (!(await existing(code))) return code;
  }
  // Extremely unlikely fallback.
  return `X-${randomBytes(6).toString("hex").toUpperCase()}`;
}

/** Cryptographically secure integer in [min, max). */
export function secureInt(min: number, max: number): number {
  return randomInt(min, max);
}

/** Fisher–Yates shuffle driven by crypto.randomInt. */
export function secureShuffle<T>(input: readonly T[]): T[] {
  const items = [...input];
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = secureInt(0, i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
