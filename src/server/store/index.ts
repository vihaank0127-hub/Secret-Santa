import { createMemoryStore } from "./memory-store";
import type { SecretSantaStore } from "./types";

/**
 * Store selection — the ONE place where the data backend is chosen.
 *
 * Set `SECRET_SANTA_STORE=postgres` after wiring the Vercel database
 * (see docs/DATABASE_INTEGRATION.md). Until then the app runs on the ephemeral
 * in-memory driver and says so honestly in the UI.
 */

const globalForStore = globalThis as typeof globalThis & {
  __secretSantaStore?: SecretSantaStore;
};

function resolveStore(): SecretSantaStore {
  const driver = (process.env.SECRET_SANTA_STORE ?? "memory").toLowerCase();

  if (driver === "postgres" || driver === "postgresql") {
    throw new Error(
      "[secret-santa] SECRET_SANTA_STORE=postgres but no Postgres driver is registered yet. " +
        "Implement createPostgresStore() from docs/DATABASE_INTEGRATION.md and return it here.",
    );
  }

  if (driver !== "memory") {
    throw new Error(`[secret-santa] Unknown SECRET_SANTA_STORE driver: ${driver}`);
  }

  return createMemoryStore();
}

export const store: SecretSantaStore = globalForStore.__secretSantaStore ?? resolveStore();

globalForStore.__secretSantaStore = store;

export const storageInfo = {
  driver: store.driver,
  persistent: store.persistent,
  label: store.persistent ? "Postgres connected" : "Temporary in-memory storage",
  notice: store.persistent
    ? "Groups, draws and wishlists are stored in your Vercel Postgres database."
    : "Database not connected yet — groups live in server memory only and disappear on restart or redeploy.",
} as const;

export type { SecretSantaStore } from "./types";
