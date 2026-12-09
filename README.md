# Secret Santa — a premium interactive Christmas experience

Create a group, share one invite link, let everyone draw a name at random, and let each guest
open a golden envelope in private. Optional wishlists, a live countdown in the event's own
timezone, and a lot of very deliberate animation.

**Stack:** Next.js (App Router) · TypeScript · React 19 · Tailwind CSS v4 · Framer Motion ·
Lucide icons.

---

## Storage status (read this first)

No database was created or configured for this build — per the brief, that happens separately on
Vercel. The app therefore runs on an **ephemeral in-memory driver**:

- groups live in the Node process only and are lost on restart / redeploy,
- they are not shared between serverless instances,
- the UI says so plainly (dismissible banner) and `GET /api/health` reports
  `storage: { driver: "memory", persistent: false }`.

Everything is wired so that connecting Postgres is a **single-file change**:
**[`docs/DATABASE_INTEGRATION.md`](docs/DATABASE_INTEGRATION.md)** contains the Drizzle schema,
raw DDL, the complete `createPostgresStore()` adapter, the env vars and a verification checklist.

---

## Structure

```
src/
  app/
    page.tsx                      landing (hero, how it works, footer)
    create/page.tsx               create a group → invite + organiser links
    join/page.tsx                 join by code or pasted link
    join/[code]/page.tsx          invite card + name entry
    organiser/[token]/page.tsx    organiser dashboard (private token)
    s/[token]/page.tsx            participant dashboard (private token)
    api/
      health                      app + storage status
      groups                      POST create
      groups/[code]               GET public group card
      groups/[code]/participants  POST join
      organiser/[token]           GET dashboard data (never contains pairs)
      organiser/[token]/draw      POST run the draw once
      organiser/[token]/participants/[participantId]  DELETE before the draw
      participant/[token]         GET private view
      participant/[token]/reveal  POST the only endpoint that returns a name
      participant/[token]/wishlist[/itemId]  POST / PATCH / DELETE
  server/
    crypto.ts                     CSPRNG ids, tokens, invite codes, shuffles
    assignment.ts                 secure derangement (server-only)
    http.ts                       response + error envelope
    services/                     groups · participants · draw · wishlist · views
    store/                        SecretSantaStore contract + memory driver
  components/
    fx/                           AmbientStage (snow + gold motes), GoldenBurst
    landing/                      SiteNav, Hero, HowItWorks, JoinDialog
    ui/                           Button, Dialog
    Countdown, GiftBox, RevealEnvelope, DrawSequence, ShareLinks, LightStrand …
  lib/                            types, validation (zod), datetime/timezone, api client, hooks
scripts/e2e-check.mjs             63-assertion journey test against a running build
```

### Where the privacy walls live

| Rule | Enforced in |
|---|---|
| Assignments generated server-side, cryptographically random, once | `server/services/draw-service.ts` + `server/assignment.ts` |
| Nobody draws themselves; everyone gives once and receives once | `createAssignments` + `assertValidAssignments` + (later) unique DB indexes |
| Organiser can never see the pairs or wishlists | `server/services/views.ts` → `toOrganiserView` shape |
| A guest sees only their own recipient, and only after they reveal | `server/services/participant-service.ts` |
| Only the assigned Secret Santa reads a wishlist | reveal path in `participant-service.ts` |
| Duplicate names blocked, joining closes at the draw | `joinGroup` |
| Organiser can play too (toggle at creation; own private player link, listed as "You · organiser") | `group-service.ts` + `groups.organiser_participant_id` |
| Draw animation shows names only, never pairings | `shuffle` field from `draw-service.ts` |

---

## Run it

```bash
npm install
npm run build
npm run start            # http://localhost:3000
```

End-to-end journey test (create → join ×5 → remove → draw → reveal ×4 → wishlist CRUD → privacy):

```bash
npm run build && npx next start -p 3111 &
BASE=http://127.0.0.1:3111 node scripts/e2e-check.mjs
```

## Connect the Vercel database later

1. Provision Postgres and set `DATABASE_URL` (pooled host recommended for serverless).
2. Paste the schema from the guide into `src/db/schema.ts`, run `npx drizzle-kit push`.
3. Add `src/server/store/postgres-store.ts` (full implementation in the guide) and return it from
   `resolveStore()` in `src/server/store/index.ts`.
4. Set `SECRET_SANTA_STORE=postgres`.
5. Work through the verification checklist — persistence is only "done" once those pass.

No service, route or component needs to change: they all talk to the `SecretSantaStore` contract.
