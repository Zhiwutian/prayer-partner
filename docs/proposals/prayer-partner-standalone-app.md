# Proposal: Prayer Partner standalone app

**Status:** Proposed (not started).

**Target repo:** [github.com/Zhiwutian/prayer-partner](https://github.com/Zhiwutian/prayer-partner)

**Source template:** This monorepo (bible app / full-stack template)—same stack as [workout-tracker](workout-tracker-build-plan.md) split-host pattern where applicable.

## Goal

Launch **Prayer Partner** as a **standalone** web app (separate repo and database) that lets signed-in users:

1. **Prayer partner profiles** — name, prayer focus / other info, hosted image URL, journal notes.
2. **Prayer lists** — topic-based lists with ordered partner membership.
3. **Prayer reminders** — daily reminder time (in-app while open; optional browser notification).
4. **Prayer session tracking** — log list and partner prayers; streaks; last-prayed signals.

The bible app (**Scripture and Solace**) will **not** embed prayer UI after cutover; it will offer an **optional external link** to Prayer Partner for discovery only.

## Non-goals

- Shared/collaborative prayer lists or multi-user accounts.
- Image upload hosting (MVP: http(s) URL only).
- Multiple reminder slots per day (MVP: one daily time).
- Background push / email / SMS reminders (post-MVP Web Push).
- Automatic migration of prayer data from the bible app database.
- Requiring a bible app account to use Prayer Partner (or vice versa).

## Locked product decisions

| Topic | Decision |
|-------|----------|
| Bible app after launch | **Link only** — remove in-app prayer routes/API; nav opens `VITE_PRAYER_PARTNER_APP_URL` |
| Auth & data | **Same Auth0 tenant; new Prayer Partner database** — separate `users` rows; no shared prayer data |
| Product independence | **Both apps optional** — full standalone sign-up; bible link is discovery only |
| Session logging | **List “Pray now”** and **partner “Pray now”** on partner detail |
| Session display | **Option A (locked)** — scoped histories + combined home feed (see below) |

### Standalone auth (clarification)

**Same Auth0** means the same identity provider (Google, email, etc.) under one tenant—not “must already use the bible app.”

| Scenario | Outcome |
|----------|---------|
| New user on Prayer Partner only | Auth0 login + new user in **Prayer Partner DB** |
| Existing bible user opens Prayer Partner | Same login method; **empty** prayer data until recreated |
| Both apps | Two databases; prayer data only in Prayer Partner |

Recommended: **two Auth0 SPA applications** (or one app with both callback URL sets) for correct redirects and branding.

## Current state (this repo)

Prayer functionality is **production-shaped** in the bible monorepo—not a stub:

| Area | Location |
|------|----------|
| Contracts | [`shared/prayer-contracts.ts`](../../shared/prayer-contracts.ts) |
| API | [`server/controllers/prayer/prayer-controller.ts`](../../server/controllers/prayer/prayer-controller.ts), [`server/services/prayer-service.ts`](../../server/services/prayer-service.ts) |
| Routes | [`server/routes/api.ts`](../../server/routes/api.ts) (`/api/prayer/*`, `/api/prayer-partners/*`, `/api/prayer-lists/*`) |
| DB | [`server/db/schema.ts`](../../server/db/schema.ts); migrations [`0017`](../../database/migrations/0017_prayer_partners_lists_foundation.sql), [`0018`](../../database/migrations/0018_user_prayer_settings.sql) |
| UI | [`client/src/pages/Prayer*.tsx`](../../client/src/pages/), [`client/src/features/prayer*`](../../client/src/features/) |

```mermaid
flowchart LR
  subgraph client [Client]
    Pages[PrayerPartnersPage / Detail]
    Lists[PrayerListsPage / Detail]
    Features[features/prayer APIs + reminder]
  end
  subgraph server [Server]
    Ctrl[prayer-controller]
    Svc[prayer-service]
    DB[(prayer_* tables)]
  end
  Pages --> Features --> Ctrl --> Svc --> DB
```

### MVP coverage today vs net-new work

| MVP feature | In bible app today | Net-new for Prayer Partner |
|-------------|-------------------|----------------------------|
| Partner profiles + journal notes | Yes | Port + rebrand |
| Lists + members + reorder | Yes | Port |
| Reminders (single daily, in-app) | Yes | Port + clear UX copy |
| List session log + history | Yes | Port |
| Partner session log + history | **No** | API + UI + schema |
| Home dashboard + recent activity | **No** | New page + API |
| Partner `lastPrayedAt` | **No** | Derive from partner sessions |
| Public landing + standalone shell | Partial (bible shell) | New `App.tsx` |
| Privacy / Terms / account delete | Partial | MVP for standalone product |

## Session display model — Option A (locked)

Two session types in `prayer_sessions`:

- **List session** — `listId` set, `partnerId` null — “I prayed for this **group**.”
- **Partner session** — `listId` null, `partnerId` set — “I prayed for **this person**.”

```mermaid
flowchart TB
  subgraph log [User logs prayer]
    ListPray[Pray now on list detail]
    PartnerPray[Pray now on partner detail]
  end
  subgraph row [prayer_sessions row]
    ListRow["listId set partnerId null"]
    PartnerRow["listId null partnerId set"]
  end
  subgraph ui [Where it shows]
    ListHist[List detail Past sessions]
    PartnerHist[Partner detail Prayer history]
    HomeFeed[Home Recent activity]
    Streak[Insights streak both count]
  end
  ListPray --> ListRow
  PartnerPray --> PartnerRow
  ListRow --> ListHist
  ListRow --> HomeFeed
  PartnerRow --> PartnerHist
  PartnerRow --> HomeFeed
  ListRow --> Streak
  PartnerRow --> Streak
```

| Surface | Shows | Does not show |
|---------|--------|----------------|
| **List detail → Past sessions** | Sessions for **this list** only | Partner-only prayers for members on the list |
| **Partner detail → Prayer history** | Sessions for **this partner** only | List group-pray sessions |
| **Home dashboard** | **All** sessions, labeled “List: …” vs “Partner: …” | — |

**Rules:**

- List hub **`lastSessionAt`** and “not prayed recently” filters use **list sessions only**—partner-only logs must not update list cards.
- **Streak** (UTC calendar days) counts **both** session types globally—not per list.
- Partner **last prayed** on roster/detail uses **partner sessions only** for MVP.

**Rejected alternatives:** mixing partner logs into list history (Option B); partner Pray now with history only on home (Option C).

## Recommended approach

### 1. New repo from template

Clone [prayer-partner](https://github.com/Zhiwutian/prayer-partner) and seed from this monorepo:

- **Keep:** `client/`, `server/`, `shared/`, `database/`, CI, `render.yaml`, `client/vercel.json`, auth/session stack, shared UI components.
- **Strip:** reader, emotions, scripture search, saved scriptures, bible-only tutorial MDX, unrelated DB tables.

### 2. Database (squashed init)

Do **not** copy bible migration journal verbatim. Squash into a clean init, e.g. `0001_prayer_partner_init.sql`:

- Tables from `0017` + `0018` (partners, lists, members, sessions, notes, `user_prayer_settings`).
- Auth: `users`, `auth_accounts`, `auth_audit_events` (minimal).
- **Add:** `partnerId` on `prayer_sessions` (FK to `prayer_partners`, set null on delete).
- **Check:** exactly one of `listId` / `partnerId` is set (xor).
- Keep `listNameSnapshot` required (`"Partner: {name}"` or list name).

### 3. API changes (beyond port)

| Endpoint | Purpose |
|----------|---------|
| `POST/GET /api/prayer-partners/:partnerId/sessions` | Partner Pray now + history |
| `POST/GET /api/prayer-lists/:listId/sessions` | Unchanged semantics (list-only) |
| `GET /api/prayer/sessions/recent?limit=N` | Home feed (or extend `GET /api/prayer/insights`) |
| Existing prayer CRUD + insights + settings | Port as-is |

Extend [`shared/prayer-contracts.ts`](../../shared/prayer-contracts.ts): `PrayerSession.partnerId`, optional `sessionKind`, partner `lastPrayedAt` on list responses.

### 4. Client

- Port prayer pages and features (include [`prayer-insights-events.ts`](../../client/src/features/prayer/prayer-insights-events.ts)).
- **New:** signed-in home dashboard (`/`).
- **New:** partner detail Pray now + prayer history section.
- **New:** public landing + auth routes; **no** guest mode for prayer data.
- List session history: show **current** list members as read-only context on each row.

### 5. Deploy

| Layer | Host |
|-------|------|
| DB | Neon (new project) |
| API | Render (`db:migrate` on deploy) |
| SPA | Vercel |
| Auth0 | Same tenant; Prayer Partner SPA callbacks; `SESSION_COOKIE_SAME_SITE=none` + `CORS_ORIGIN` for split origin |

See [`docs/deployment/README.md`](../deployment/README.md).

### 6. Bible app cutover (this repo, after Prayer Partner prod)

1. Remove prayer routes, pages, API from [`client/src/App.tsx`](../../client/src/App.tsx) and [`server/routes/api.ts`](../../server/routes/api.ts).
2. Add nav link via `VITE_PRAYER_PARTNER_APP_URL` (new tab).
3. Optional redirect/interstitial for old `/prayer-partners` bookmarks.
4. Leave prayer tables in bible DB initially; drop in a follow-up migration when safe.

## Security / privacy

- Session cookie auth; `requireSessionUserId` on all prayer routes (same as today).
- No secrets in client; Auth0 + `TOKEN_SECRET` on server only.
- **MVP:** Privacy Policy + Terms (or minimal privacy + contact).
- **MVP:** Account delete endpoint (cascade on `users`) or documented support path.
- Image URLs are user-supplied http(s) links only—document trust model in Help.
- Separate production secrets/DB from bible app—do not reuse `DATABASE_URL` or `TOKEN_SECRET`.

## Rollout plan

| Phase | Work |
|-------|------|
| **1 — Bootstrap** | Init repo, prune domains, CI green, Auth0 dev URLs |
| **2 — Port + Option A APIs** | Auth + prayer domain, squashed DB, partner sessions, recent feed, tests |
| **3 — Polish** | Home dashboard, empty states, legal/account delete, reminder/streak copy, optional PWA |
| **4 — Cutover** | Deploy Prayer Partner; bible external link; remove embedded prayer |
| **5 — Post-MVP** | Web Push; per-person list session attribution; bible DB table drop; optional data import |

## Test plan

- Port and extend [`server/routes/prayer-api.test.ts`](../../server/routes/prayer-api.test.ts) for partner sessions + recent feed.
- Add 1–2 client smoke tests (sign-in → create partner → log partner session → home shows entry).
- MSW: broaden [`client/src/test/handlers.ts`](../../client/src/test/handlers.ts) beyond partial GET mocks.
- Manual: Auth0 login on split origins; list vs partner session visibility (Option A); reminder fires in-app.
- CI: `pnpm run lint`, `tsc`, `test`, `build` (prayer-partner repo).

## Risks and mitigations

| Risk | Mitigation |
|------|------------|
| Users expect migrated prayer data | Empty DB + welcome empty states; optional import script later |
| Reminder confusion on mobile | In-app + Help; PWA hint; do not promise background alarms |
| Auth0 cookies across two Vercel apps | Split-host docs; prod login test before bible link |
| Large monolith port | Explicit file inventory; aggressive prune of bible domains |
| Streak/marketing mismatch | Copy: UTC days, all prayer sessions, not per-list |

## Messaging constraints

- Do not market background reminders until Web Push ships.
- Do not market per-list streaks unless implemented.
- Same Google login on both apps does **not** merge prayer data.

## Success criteria (MVP)

- CRUD partners (name, focus, image URL, journal notes), lists, membership.
- List sessions (list history only) and partner sessions (partner history only); home shows combined feed (**Option A**).
- Partner last prayed from partner sessions; list cards unaffected by partner-only logs.
- UTC streak includes both types; insights refresh after pray actions.
- Reminder settings persist; in-app reminder at chosen local time (documented).
- Standalone sign-up; Privacy/Terms; account delete or support path.
- Bible app: external link only; CI and deploy docs complete.

## Open questions

- **Account delete:** MVP endpoint vs privacy-policy email-only for v1?
- **Routes:** keep `/prayer-partners` paths vs shorten to `/partners` in new app only?
- **Account settings:** dedicated `/settings` vs reminder modal + delete on home?

## Deferred (post-MVP)

- Web Push / reminders when app is closed.
- Multi-reminder times per day.
- Image upload (S3/R2).
- Export (JSON/CSV).
- Per-partner checkboxes on list group pray.
- One-time ETL from bible `prayer_*` tables.
- Collaborative / shared lists.

## Implementation checklist (tracking)

- [ ] `bootstrap-repo` — Create prayer-partner repo; prune; CI/deploy
- [ ] `port-backend` — Auth + prayer domain; squashed migration with `partnerId`; new session APIs; tests
- [ ] `port-frontend` — Pages, features, home dashboard, Option A UI, shell, MSW
- [ ] `mvp-polish` — Empty states, legal, copy, list session member labels, optional PWA
- [ ] `mvp-functional-gaps` — `lastPrayedAt`, insights invalidate, account delete
- [ ] `deploy-auth` — Neon, Render, Vercel, Auth0
- [ ] `bible-cutover` — External link; remove prayer UI/API; optional redirect
