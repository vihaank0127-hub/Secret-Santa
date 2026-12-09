# Database integration guide (Vercel Postgres)

This document is the **only** thing standing between the current build and a fully persistent
Secret Santa. Per the brief, **no database was created, configured or migrated** while building
this app: there are no new tables in `src/db/schema.ts`, no migrations, no Supabase, no policies.

What you have instead is a complete product running on a clearly-labelled **ephemeral in-memory
driver**, plus a single, well-defined seam to swap in Postgres.

---

## 1. Current state — read this first

| | |
|---|---|
| Storage driver | `memory` (`src/server/store/memory-store.ts`) |
| Persistence | **None.** Groups, participants, assignments and wishlists live in the Node process only. |
| Lost when | the server restarts, redeploys, or a different serverless instance handles the request |
| Shared across devices | only while the same warm instance answers |
| UI honesty | a dismissible banner (`src/components/StorageBanner.tsx`) tells visitors storage isn't connected; `/api/health` reports `{ storage: { driver, persistent: false } }` |

Nothing in the UI pretends data is saved. Until step 5 below is done, treat every group as a
live demo, not a real record.

**Requires the database before it works across users/devices:** group creation, joining, the
draw, private reveals and wishlists — i.e. every write path. They are all functional today
against a single warm process, which is exactly what the memory driver can guarantee and no more.

---

## 2. Provision the database on Vercel

1. Vercel dashboard → **Storage** → create **Postgres** (or Neon/Supabase Postgres — anything
   that gives you a pooled connection string).
2. Connect it to this project so the env vars are injected automatically, or copy them manually.
3. Required variables:

```bash
# already read by src/db/index.ts
DATABASE_URL="postgres://user:password@host:5432/db?sslmode=require"   # direct
POSTGRES_PRISMA_URL="..."   # optional, ignored by this app
# pooled connection recommended for serverless (pgbouncer / -pooler host)

# flip the store driver once the adapter below exists
SECRET_SANTA_STORE="postgres"
```

`SECRET_SANTA_STORE` is read in exactly one place: `src/server/store/index.ts`. Today, setting it
to `postgres` throws a deliberate, explanatory error rather than silently falling back to memory.

---

## 3. Schema (Drizzle) — paste into `src/db/schema.ts`

```ts
import { pgTable, text, timestamp, uuid, index, uniqueIndex } from "drizzle-orm/pg-core";

export const groups = pgTable(
  "groups",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull(),
    name: text("name").notNull(),
    organiserName: text("organiser_name").notNull(),
    organiserToken: text("organiser_token").notNull(),
    // FK to participants.id — add the constraint after both tables exist (circular). Null when the organiser only hosts.
    organiserParticipantId: uuid("organiser_participant_id"),
    eventAt: timestamp("event_at", { withTimezone: true }).notNull(),
    timezone: text("timezone").notNull(),
    location: text("location"),
    drawnAt: timestamp("drawn_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("groups_code_uidx").on(t.code), uniqueIndex("groups_organiser_token_uidx").on(t.organiserToken)],
);

export const participants = pgTable(
  "participants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    groupId: uuid("group_id").notNull().references(() => groups.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    nameKey: text("name_key").notNull(),
    token: text("token").notNull(),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
    revealedAt: timestamp("revealed_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("participants_token_uidx").on(t.token),
    uniqueIndex("participants_group_name_key_uidx").on(t.groupId, t.nameKey), // duplicate guard, enforced by the DB too
    index("participants_group_idx").on(t.groupId),
  ],
);

export const assignments = pgTable(
  "assignments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    groupId: uuid("group_id").notNull().references(() => groups.id, { onDelete: "cascade" }),
    giverId: uuid("giver_id").notNull().references(() => participants.id, { onDelete: "cascade" }),
    receiverId: uuid("receiver_id").notNull().references(() => participants.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("assignments_giver_uidx").on(t.giverId),   // everyone gives exactly once
    uniqueIndex("assignments_receiver_uidx").on(t.receiverId), // everyone receives exactly once
    index("assignments_group_idx").on(t.groupId),
  ],
);

export const wishlistItems = pgTable(
  "wishlist_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    participantId: uuid("participant_id").notNull().references(() => participants.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    note: text("note"),
    url: text("url"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("wishlist_participant_idx").on(t.participantId)],
);
```

Then apply it (no migration files needed for a fresh database):

```bash
npx drizzle-kit push
```

<details>
<summary>Raw SQL alternative</summary>

```sql
create table groups (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  organiser_name text not null,
  organiser_token text not null unique,
  organiser_participant_id uuid,
  event_at timestamptz not null,
  timezone text not null,
  location text,
  drawn_at timestamptz,
  created_at timestamptz not null default now()
);

create table participants (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups(id) on delete cascade,
  name text not null,
  name_key text not null,
  token text not null unique,
  joined_at timestamptz not null default now(),
  revealed_at timestamptz,
  unique (group_id, name_key)
);
create index participants_group_idx on participants(group_id);
-- circular FK, added once both tables exist:
alter table groups add constraint groups_organiser_participant_fk
  foreign key (organiser_participant_id) references participants(id) on delete set null;

create table assignments (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups(id) on delete cascade,
  giver_id uuid not null unique references participants(id) on delete cascade,
  receiver_id uuid not null unique references participants(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index assignments_group_idx on assignments(group_id);

create table wishlist_items (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references participants(id) on delete cascade,
  title text not null,
  note text,
  url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index wishlist_participant_idx on wishlist_items(participant_id);
```
</details>

---

## 4. The Postgres driver — `src/server/store/postgres-store.ts`

Create this file. It implements the existing `SecretSantaStore` contract
(`src/server/store/types.ts`), so **no service, route or component changes**.

```ts
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { assignments, groups, participants, wishlistItems } from "@/db/schema";
import type {
  AssignmentRecord, CreateGroupRecord, CreateParticipantRecord, CreateWishlistItemRecord,
  GroupRecord, ParticipantRecord, SecretSantaStore, WishlistItemRecord,
} from "./types";

const iso = (value: Date | string | null) =>
  value === null ? null : value instanceof Date ? value.toISOString() : new Date(value).toISOString();

const toGroup = (row: typeof groups.$inferSelect): GroupRecord => ({
  id: row.id, code: row.code, name: row.name, organiserName: row.organiserName,
  organiserToken: row.organiserToken, organiserParticipantId: row.organiserParticipantId,
  eventAt: iso(row.eventAt)!, timezone: row.timezone,
  location: row.location, drawnAt: iso(row.drawnAt), createdAt: iso(row.createdAt)!,
});

const toParticipant = (row: typeof participants.$inferSelect): ParticipantRecord => ({
  id: row.id, groupId: row.groupId, name: row.name, nameKey: row.nameKey, token: row.token,
  joinedAt: iso(row.joinedAt)!, revealedAt: iso(row.revealedAt),
});

const toWish = (row: typeof wishlistItems.$inferSelect): WishlistItemRecord => ({
  id: row.id, participantId: row.participantId, title: row.title, note: row.note, url: row.url,
  createdAt: iso(row.createdAt)!, updatedAt: iso(row.updatedAt)!,
});

const toAssignment = (row: typeof assignments.$inferSelect): AssignmentRecord => ({
  id: row.id, groupId: row.groupId, giverId: row.giverId, receiverId: row.receiverId,
  createdAt: iso(row.createdAt)!,
});

export function createPostgresStore(): SecretSantaStore {
  return {
    driver: "postgres",
    persistent: true,

    async groupCodeExists(code) {
      const rows = await db.select({ id: groups.id }).from(groups).where(eq(groups.code, code.toUpperCase())).limit(1);
      return rows.length > 0;
    },
    async createGroup(input: CreateGroupRecord) {
      const [row] = await db.insert(groups).values({
        code: input.code, name: input.name, organiserName: input.organiserName,
        organiserToken: input.organiserToken, organiserParticipantId: input.organiserParticipantId,
        eventAt: new Date(input.eventAt),
        timezone: input.timezone, location: input.location,
      }).returning();
      return toGroup(row);
    },
    async getGroupById(id) {
      const rows = await db.select().from(groups).where(eq(groups.id, id)).limit(1);
      return rows[0] ? toGroup(rows[0]) : null;
    },
    async getGroupByCode(code) {
      const rows = await db.select().from(groups).where(eq(groups.code, code.trim().toUpperCase())).limit(1);
      return rows[0] ? toGroup(rows[0]) : null;
    },
    async getGroupByOrganiserToken(token) {
      const rows = await db.select().from(groups).where(eq(groups.organiserToken, token)).limit(1);
      return rows[0] ? toGroup(rows[0]) : null;
    },
    async markGroupDrawn(groupId, drawnAt) {
      // Guarded update: only succeeds if drawn_at is still null, so the draw can't run twice.
      const rows = await db.update(groups).set({ drawnAt: new Date(drawnAt) })
        .where(and(eq(groups.id, groupId), eq(groups.drawnAt, null as never))).returning();
      if (rows[0]) return toGroup(rows[0]);
      return this.getGroupById(groupId);
    },

    async setOrganiserParticipant(groupId, participantId) {
      const rows = await db.update(groups).set({ organiserParticipantId: participantId })
        .where(eq(groups.id, groupId)).returning();
      return rows[0] ? toGroup(rows[0]) : null;
    },
    async createParticipant(input: CreateParticipantRecord) {
      const [row] = await db.insert(participants).values({
        groupId: input.groupId, name: input.name, nameKey: input.nameKey, token: input.token,
      }).returning();
      return toParticipant(row);
    },
    async listParticipants(groupId) {
      const rows = await db.select().from(participants)
        .where(eq(participants.groupId, groupId)).orderBy(asc(participants.joinedAt));
      return rows.map(toParticipant);
    },
    async getParticipantById(id) {
      const rows = await db.select().from(participants).where(eq(participants.id, id)).limit(1);
      return rows[0] ? toParticipant(rows[0]) : null;
    },
    async getParticipantByToken(token) {
      const rows = await db.select().from(participants).where(eq(participants.token, token)).limit(1);
      return rows[0] ? toParticipant(rows[0]) : null;
    },
    async deleteParticipant(id) {
      await db.delete(participants).where(eq(participants.id, id)); // cascades to wishlist + assignments
    },
    async markRevealed(participantId, revealedAt) {
      const rows = await db.update(participants).set({ revealedAt: new Date(revealedAt) })
        .where(and(eq(participants.id, participantId), eq(participants.revealedAt, null as never))).returning();
      if (rows[0]) return toParticipant(rows[0]);
      return this.getParticipantById(participantId);
    },

    async createAssignments(rows) {
      if (rows.length === 0) return;
      await db.insert(assignments).values(rows.map((row) => ({
        groupId: row.groupId, giverId: row.giverId, receiverId: row.receiverId,
      })));
    },
    async listAssignments(groupId) {
      const rows = await db.select().from(assignments).where(eq(assignments.groupId, groupId));
      return rows.map(toAssignment);
    },
    async getAssignmentForGiver(giverId) {
      const rows = await db.select().from(assignments).where(eq(assignments.giverId, giverId)).limit(1);
      return rows[0] ? toAssignment(rows[0]) : null;
    },

    async createWishlistItem(input: CreateWishlistItemRecord) {
      const [row] = await db.insert(wishlistItems).values({
        participantId: input.participantId, title: input.title, note: input.note, url: input.url,
      }).returning();
      return toWish(row);
    },
    async updateWishlistItem(id, participantId, patch) {
      const rows = await db.update(wishlistItems)
        .set({ title: patch.title, note: patch.note, url: patch.url, updatedAt: new Date() })
        .where(and(eq(wishlistItems.id, id), eq(wishlistItems.participantId, participantId))).returning();
      return rows[0] ? toWish(rows[0]) : null;
    },
    async deleteWishlistItem(id, participantId) {
      const rows = await db.delete(wishlistItems)
        .where(and(eq(wishlistItems.id, id), eq(wishlistItems.participantId, participantId))).returning();
      return rows.length > 0;
    },
    async listWishlist(participantId) {
      const rows = await db.select().from(wishlistItems)
        .where(eq(wishlistItems.participantId, participantId)).orderBy(asc(wishlistItems.createdAt));
      return rows.map(toWish);
    },
  };
}
```

Then register it in `src/server/store/index.ts`:

```ts
import { createPostgresStore } from "./postgres-store";
// ...inside resolveStore():
if (driver === "postgres" || driver === "postgresql") return createPostgresStore();
```

---

## 5. Verification checklist after connecting

Run these against the deployed preview; only then is persistence "done".

- [ ] `GET /api/health` returns `storage.driver === "postgres"` and `persistent === true`
- [ ] the storage banner no longer appears in the UI
- [ ] create a group → restart/redeploy → the organiser link still resolves
- [ ] join from a **different browser/device** → the organiser list updates within ~8s
- [ ] duplicate name in the same group → rejected (DB unique index also enforces it)
- [ ] start the draw with 2 and with 10 guests → second attempt returns `already_drawn`
- [ ] organiser response contains **no** assignment or wishlist fields
- [ ] participant A's reveal never exposes participant B's name
- [ ] recipient wishlist visible to their Secret Santa only; empty state copy shows when absent
- [ ] countdown matches the event timezone from a device set to a different zone

---

## 6. Invariants to preserve (already implemented — don't regress them)

- Assignment generation is server-only: `src/server/assignment.ts` + `src/server/services/draw-service.ts`.
  It uses `crypto.randomInt` (never `Math.random`), rejects self-matches, and guarantees exactly
  one giver and one receiver per participant. It runs **once** per group.
- Tokens are `crypto.randomBytes(24).toString("base64url")`; group codes come from a CSPRNG alphabet.
- The organiser view (`toOrganiserView`) and public group view (`toGroupSummary`) structurally cannot
  carry assignments or wishlists.
- A recipient's wishlist is only ever read inside `revealAssignment` / `getParticipantView` for the
  matched giver.
- The draw animation receives a shuffled list of *names only* — no pairing data reaches the browser.
- The organiser may also play ("I'm playing too" at creation). They are stored as an ordinary
  participant linked from `groups.organiser_participant_id`, receive a normal private player
  token, and can never be deleted via the organiser API. The organiser view exposes only the
  organiser's *own* player token — still no pairings, not even their own.

## 7. Optional hardening once Postgres is live

- Rate-limit `POST /api/groups`, `POST /api/groups/[code]/participants` and `POST /api/participant/[token]/reveal`
  (e.g. Upstash Ratelimit) — the memory driver made abuse low-impact; a real database deserves it.
- Add an expiry/cleanup job for groups whose `event_at` is more than a year old.
- Move `organiser_token` / `participant.token` to hashed values if you ever add admin tooling that
  queries those tables directly.
