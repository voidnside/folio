# System architecture

**Status:** The API-extraction migration is complete through the web UI slice;
the remaining phase is the demo workflow (seed script and the sign-up gate).
The open product decisions remain listed in the
[product brief](./product-brief.md#open-decisions). Data shape lives in the
[data model](./data-model.md).

## Accepted decisions

- **Single web product, three planned clients.** The website ships first; a
  mobile app is expected later but its framework, push, and offline plans are
  open. Hosting/provider selection (including any Cloudflare runtime) is also
  open.
- **pnpm monorepo with a separately releasable API.**
  - `apps/web` — Next.js 16 (App Router, React 19, Tailwind, Cache
    Components). UI only: no database access, no Better Auth server code.
  - `apps/api` — Fastify on Node: Better Auth, Prisma, and every domain
    operation under a versioned REST contract.
  - `packages/db` — owns the Prisma schema, migrations, and config.
  - `packages/api-client` — OpenAPI document and generated TypeScript types
    consumed by the web app.
- **REST + OpenAPI as the client contract.** Code-first Fastify/TypeBox route
  schemas generate `/api/openapi.json` (`pnpm contract`), which generates the
  client types. Resource routes live under `/api/v1`; Better Auth keeps
  `/api/auth`.
- **PostgreSQL** as the system of record; **embedded PostgreSQL** for local
  development (no Docker required).
- **Self-hosted authentication with Better Auth** (email + password with
  email verification; social login deferred). The API is the only auth
  authority; sessions last 30 days and roll forward with activity.
- Local dev keeps the browser same-origin: Next rewrites `/api/*` to the API
  (`API_ORIGIN`, default `http://localhost:4000`).

## Runtime topology

```text
Next.js web (:3000) ── /api rewrite ──┐
                                       ├──► Fastify API (:4000) ──► PostgreSQL
Expo/mobile (later, same contract) ────┘         │
                                                 └── Better Auth (/api/auth)
```

- The web app never connects to PostgreSQL; it forwards request cookies to
  the API for every domain read and write.
- No queue or feed service in v1; notification fan-out happens inline in the
  API.

## Application shape

- `apps/web/src/lib/api.ts` — the web's only door to domain data: cookie
  forwarding, one shared error shape, `ApiRequestError` handling.
- `apps/web/src/lib/session.ts` — session reads call the API's
  `get-session` over HTTP; Server Actions are thin adapters over REST.
- `apps/web/src/proxy.ts` — optimistic protection of `/dashboard/*` and
  `/feed` (cookie presence only); every API endpoint re-verifies the session.
- `apps/api/src/routes/v1/*` — public reads, feed, owner operations, and
  `/me` (relationships, follows, likes, handle, notifications, sessions).
- `apps/api/src/services/*` — domain logic and authorization; route handlers
  stay thin.

## Content lifecycle (settled rules encoded in the API)

- Published-article edits take effect immediately and each published save
  snapshots the previous text into private revision history; restore snapshots
  the current text first.
- Article/blog deletion is a soft delete into a restorable trash; restoring a
  blog restores each article's prior state. Permanent purge requires password
  re-authentication and leaves a **slug tombstone** so old URLs can never point
  at different content.
- Old handles redirect permanently to the current handle and stay reserved
  until the account is deleted.

## Notifications and sessions

- The web inbox records new followers, article likes, and newly published
  articles. Unread likes of one article group into a single item (count plus
  the latest actors); opening an item marks it read; there is no device push.
- Account settings list active sessions (device and dates, never IP
  addresses or tokens) with per-session revoke and sign-out-everywhere.

## Authentication

- Better Auth runs only inside the API: sign-up, sign-in, email verification,
  session issuance and revocation.
- Email verification is required before the first sign-in; in development the
  verification link is printed to the API server log until SMTP is configured.
- Sessions are database-backed httpOnly cookies. Public routes need no
  session; follows, likes, and owner writes are validated on the API.

## Feeds

- Home feed: published articles by followed authors, across all of the
  author's blogs, newest first.
- Explore: recent public articles, newest first.
- Both are served by the API with fixed 20-item cursor pagination; no
  precomputed timelines. See the
  [feed pagination note](./research/feed-pagination.md).

## Content safeguards

- The API checks blog ownership on every write; client-side checks are only
  UX hints.
- Markdown is rendered on the server by the web app with raw HTML disabled
  (see the [Markdown note](./research/markdown-rendering.md)).
- Drafts and soft-deleted content never leave the API's public reads; feeds
  and Explore filter both.
- Follow/like operations require an authenticated session; likes are limited
  to published articles.

## Open decisions

The product-level decisions that remain open are listed in the
[product brief](./product-brief.md#open-decisions).

## Implementation sequence

### Original v1 build (all complete)

1. Establish the app and database foundation, authentication, and user
   identity.
2. Add blog and article management, including draft and publish behavior.
3. Build public author, blog, and article pages.
4. Add author follows, likes, the home feed, and Explore.
5. Add validation, access-control tests, metadata, and accessibility checks.

### API extraction migration (2026-12-07/08)

1. Baseline the existing database without resetting it; keep the physical
   backup path. *(complete)*
2. Restructure into the pnpm workspace; root scripts delegate to `apps/web`.
   *(complete)*
3. Move Better Auth and Prisma ownership to the API; web reads sessions over
   HTTP. *(complete)*
4. Build the versioned `/api/v1` endpoints with code-first OpenAPI and API
   tests. *(complete)*
5. Cut the web over slice by slice; remove all direct Prisma usage from
   `apps/web`. *(complete)*
6. Schema changes (revisions, handle aliases, tombstones, soft delete,
   notifications) and the deferred endpoints. *(complete)*
7. Demo workflow: idempotent seed script and the `ALLOW_SIGN_UP` gate.
   *(pending)*

## Validation, tests, and accessibility

- Validation sits next to the data in the API: handle/slug rules, required
  fields, uniqueness (database constraints plus Better Auth hooks), and
  ownership checks on every mutation. Purge additionally requires the
  account password.
- `pnpm test` runs both suites: web pure-function tests, and a 51-test API
  suite against the embedded PostgreSQL covering ownership 404s, draft
  privacy, publish/unpublish, revision snapshot/restore, soft
  delete/restore/purge with tombstones, handle aliases and reservations,
  notification grouping and read states, session listing/revocation, feed
  ordering, and cursor pagination.
- Public pages emit per-page titles, descriptions, and Open Graph tags via
  `generateMetadata`.
- Accessibility review (2026-12-07): every input has a linked label, form
  errors use `role="alert"`, pages keep a single `h1` with `header`, `nav`,
  and `main` landmarks, a skip-to-content link is the first focusable
  element, focus indicators use browser defaults, and a low-contrast
  placeholder was corrected (`zinc-400` → `zinc-500` in light mode). There
  are no images yet, so no alt-text concerns; recheck if cover images are
  ever decided.
