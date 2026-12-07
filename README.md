# Social Blogging

Social Blogging is a social publishing network centered on long-form blog articles. People
can own multiple blogs, publish articles, follow authors, and read a feed of
writing from those authors.

This repository's **five-step v1 implementation sequence is complete**:
accounts with email+password authentication, blog/article management with
draft and publish flows, public author/blog/article pages with Markdown
rendering, the social layer (follows, likes, home feed, Explore), and the
hardening step (tests, metadata, accessibility) all work end-to-end. The
open product decisions listed in the docs remain unsettled and can still
change behavior.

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

- Modular monolith: one Next.js App Router application with TypeScript serves
  the public pages, the dashboard, and the API.
- PostgreSQL with Prisma; local development uses an embedded PostgreSQL
  server, with no Docker required.
- Self-hosted authentication with Better Auth: email and password with email
  verification; social login is deferred.
- Markdown articles with draft and published states; only published articles
  are publicly readable.
- Chronological home and Explore feeds queried from PostgreSQL with cursor
  pagination; no precomputed feed in v1.
- Single-owner blogs in v1; follows and likes are per user.
- Deferred: comments, search, tags, recommendations, notifications, custom
  domains and themes, and team collaboration.

## Development

Requires Node.js 24 and pnpm (the exact pnpm version is pinned in
`package.json`).

```sh
pnpm install
pnpm db:start    # embedded PostgreSQL — keep it running
pnpm db:push     # apply the Prisma schema (first run)
pnpm dev
pnpm test        # test suite (requires the database from db:start)
```

The app runs on http://localhost:3000. In development, email verification
links are printed to the `pnpm dev` server console until an SMTP provider is
configured. After schema changes, run `pnpm db:generate` to refresh the
Prisma client (`pnpm db:push` applies schema changes to the database).
