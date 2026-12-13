# Folio

Folio is a social publishing network centered on long-form blog articles. People
can own multiple blogs, publish articles, follow authors, and read a feed of
writing from those authors.

The full v1 feature set works end-to-end: accounts with email+password
authentication, blog/article management (including revisioned publishing,
unpublish, and a restorable trash), public pages with Markdown rendering, the
social layer (follows, likes, home feed, Explore), notifications inbox, and
session controls. The app is a **pnpm workspace** in which a separately
releasable Fastify API owns the database and Better Auth, while Next.js is a
UI client over its REST contract — see
[docs/system-architecture.md](docs/system-architecture.md). The open product
decisions listed in the docs remain unsettled and can still change behavior.

## Status

Complete and tested locally, **not deployed** — there is no hosted demo.
The setup below starts an embedded PostgreSQL and both apps on your own
machine. The Alice/Bob accounts and articles created by the seed are
**development-only sample data**: they exist to make every flow explorable
on localhost and are never intended as production content.

## Highlights

- **API-first split** — Fastify owns the database and Better Auth; Next.js is
  a pure client over a versioned `/api/v1` REST contract whose types are
  generated from the OpenAPI document. CI regenerates the contract and fails
  on any drift, so the two can never disagree.
- **Auth** — email + password with verification, 30-day rolling sessions and
  hashed session tokens; library choice researched and recorded
  (Better Auth vs Auth.js vs hand-rolled).
- **Content lifecycle** — Markdown articles with explicit draft/published
  invariants, revisioned publishing, unpublish and a restorable trash.
- **Feeds** — chronological cursor pagination, chosen against offset and
  precomputed alternatives in a written research note.
- **62 tests** plus CI gates: lint, typecheck, embedded PostgreSQL, migrate,
  seed, OpenAPI contract sync and production build.

## Screenshots

**Explore — recent public articles, newest first**

![Explore page listing three articles by Alice Writer](docs/screenshots/01-explore.jpeg)

**Article view — rendered Markdown, byline and like button**

![Hello World article page with rendered paragraph and a Like button](docs/screenshots/02-article.jpeg)

**Home feed — chronological writing from followed authors**

![Your feed listing three articles from Alice Writer](docs/screenshots/03-feed.jpeg)

**Editor — title, slug, excerpt and Markdown body**

![New article form filled with a title, excerpt and Markdown content](docs/screenshots/04-editor.jpeg)

**Notifications — follows and likes recorded server-side**

![Notifications inbox showing a new like and a new follower](docs/screenshots/05-notifications.jpeg)

## Documentation

- [Product brief](docs/product-brief.md) — vision, v1 scope, product behavior,
  routes, and open product decisions.
- [System architecture](docs/system-architecture.md) — accepted decisions,
  runtime shape, authentication, feeds, and the implementation sequence.
- [Data model](docs/data-model.md) — entities, constraints, proposed indexes,
  and the decisions that would change the schema.
- [Content lifecycle](docs/content-lifecycle.md) — draft/publish invariants,
  editing and slug-change consequences, and required test cases.
- [Auth library research](docs/research/auth-library-comparison.md) —
  Better Auth vs Auth.js vs hand-rolled auth, and why Better Auth was picked.
- [Feed pagination research](docs/research/feed-pagination.md) — cursor vs
  offset vs precomputed feeds for the v1 chronological feeds.
- [Markdown rendering research](docs/research/markdown-rendering.md) —
  server-side rendering options and raw-HTML/XSS handling.
- [Local database research](docs/research/local-database-choice.md) —
  embedded PostgreSQL vs Docker vs SQLite for development.
- [Session caching research](docs/research/session-caching-next16.md) —
  reading Better Auth sessions with Cache Components in Next.js 16.
- [Initial architecture draft](docs/archive/architecture.md) — the original
  combined product and architecture document, kept for history.

## Current direction

- pnpm workspace: `apps/web` (Next.js UI, no database access), `apps/api`
  (Fastify: Better Auth, Prisma, and the versioned `/api/v1` REST
  contract), `packages/db` (schema/migrations), and `packages/api-client`
  (generated OpenAPI types). Hosting/provider for the API remains undecided.
- PostgreSQL with Prisma; local development uses an embedded PostgreSQL
  server, with no Docker required.
- Self-hosted authentication with Better Auth: email and password with email
  verification; social login is deferred.
- Markdown articles with draft and published states; only published articles
  are publicly readable.
- Chronological home and Explore feeds queried from PostgreSQL with cursor
  pagination; no precomputed feed in v1.
- Single-owner blogs in v1; follows and likes are per user.
- The web records notifications for follows, likes, and new articles;
  device push is deferred.
- Deferred: comments, search, tags, recommendations, custom domains and
  themes, and team collaboration.

## Development

Requires Node.js 24 and pnpm (the exact pnpm version is pinned in
`package.json`).

```sh
pnpm install                       # postinstall generates the Prisma client
pnpm db:start                      # embedded PostgreSQL — keep it running
pnpm db:migrate                     # apply migrations (first run)
pnpm --dir apps/api dev             # Fastify API on :4000
pnpm dev                            # web on :3000 (proxies /api to :4000)
pnpm test                           # web + API suites (needs the database)
pnpm contract                       # refresh OpenAPI + client types
pnpm --dir apps/api seed           # idempotent Alice/Bob demo data
```

Demo accounts come from the seed: `alice@example.com` and
`bob@example.com`, with the password stored as `DEMO_SEED_PASSWORD` in `.env`.
These credentials and their articles exist only in your local database —
nothing about the seed is meant for a deployed environment. Sign-up is
disabled by default; set `ALLOW_SIGN_UP=true` in `.env` to
exercise registration.

The website runs on http://localhost:3000 and the API on
http://localhost:4000 (the website proxies `/api/*` to it, so the browser
stays same-origin). In development, email verification links are printed to
the **API** server console until an SMTP provider is configured. After schema
changes, run `pnpm db:generate`; after API route or schema changes, run
`pnpm contract` to regenerate the OpenAPI document and client types.
