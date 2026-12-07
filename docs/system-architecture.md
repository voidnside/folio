# System architecture

**Status:** The five-step v1 implementation sequence is complete; all
milestones are implemented and verified. The open product decisions remain
listed in the [product brief](./product-brief.md#open-decisions). Data shape
lives in the [data model](./data-model.md).

## Accepted decisions

- **Modular monolith.** Public pages, the dashboard, and data access live in
  one application. There is no separate feed service in v1.
- **Next.js (App Router) with TypeScript.** The app is scaffolded on Next.js 16
  with React 19 and Tailwind CSS.
- **PostgreSQL** as the system of record.
- **Prisma** as the data-access layer.
- **Self-hosted authentication with Better Auth.** Email and password with
  email verification; social login is deferred. This settles the previously
  open question about sign-in methods and the auth library.
- **Embedded PostgreSQL for local development.** Development runs a local
  embedded Postgres server without Docker; production targets PostgreSQL.

## Runtime topology

- One Next.js application serves the public site, the dashboard, and the API
  route handlers, including the Better Auth endpoint under `/api/auth`.
- One PostgreSQL database holds authentication data and domain data.
- No queue, worker, cache, or feed service in v1; all reads and writes go
  through the application to the database.

## Application shape

- `src/app` — pages and route handlers (App Router).
- `src/proxy.ts` — optimistic route protection: unauthenticated visitors are
  redirected away from `/dashboard` before rendering. This is a convenience
  layer only; every write verifies the session next to the data.
- Session reads happen on the server. With Cache Components enabled,
  session-dependent UI streams behind `<Suspense>` boundaries so the static
  shell still prerenders.
- The Prisma client and session helpers are server-only modules; no data
  access runs in the browser.

## Authentication

- Better Auth handles sign-up, sign-in, email verification, and sessions.
- Credentials are email and password; email verification is required before
  the first sign-in. In development, verification links are printed to the
  server log until an SMTP provider is configured.
- Sessions are database-backed and delivered through an httpOnly cookie.
- Public routes need no session. Following, liking, and dashboard writes
  require an authenticated session, validated on the server.

## Feeds

- Home feed: published articles by followed authors, across all of the
  author's blogs, newest first.
- Explore: recent public articles, newest first.
- Both are queried from PostgreSQL with cursor pagination in v1. Precomputed
  timelines are out of scope. See the
  [feed pagination note](./research/feed-pagination.md).

## Content safeguards

- Check blog ownership on every write operation.
- Render Markdown on the server; disable raw HTML or sanitize it.
- Keep drafts private and expose only published articles on public routes and
  feeds.
- Validate follow and like operations against authenticated users.

## Open decisions

The product-level decisions that remain open are listed in the
[product brief](./product-brief.md#open-decisions).

## Implementation sequence

1. Establish the app and database foundation, authentication, and user
   identity. *(complete)*
2. Add blog and article management, including draft and publish behavior.
   *(complete)*
3. Build public author, blog, and article pages. *(complete)*
4. Add author follows, likes, the home feed, and Explore. *(complete)*
5. Add validation, access-control tests, metadata, and accessibility checks.
   *(complete)*

## Validation, tests, and accessibility

- Server-side validation sits close to the data: handle and slug rules are
  re-checked in server actions and Better Auth hooks, required fields are
  validated on the server, and uniqueness is enforced by database
  constraints.
- `pnpm test` runs a Vitest suite against the embedded PostgreSQL:
  ownership checks (non-owners get 404s), draft privacy on every public read,
  follow/like guards and uniqueness constraints, feed ordering and cursor
  pagination, and pure-function tests for handle, slug, and cursor rules.
- Public pages emit per-page titles and descriptions with basic Open Graph
  tags via `generateMetadata`.
- Accessibility review (2026-12-07): every input has a linked label, form
  errors use `role="alert"`, pages keep a single `h1` with `header`, `nav`,
  and `main` landmarks, a skip-to-content link is the first focusable
  element, focus indicators use browser defaults, and a low-contrast
  placeholder was corrected (`zinc-400` → `zinc-500` in light mode). There
  are no images yet, so no alt-text concerns; recheck if cover images are
  ever decided.
