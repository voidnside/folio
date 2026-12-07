# Ecom

Ecom is a social publishing network centered on long-form blog articles. People
can own multiple blogs, publish articles, follow authors, and read a feed of
writing from those authors.

This repository is in the **foundation implementation phase**: the Next.js app
scaffold exists, and the database, authentication, and user identity are being
wired up. It is not yet the complete product; product rules continue to settle
alongside the documentation.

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
pnpm dev
```

The app runs on http://localhost:3000. Database and authentication setup are
part of the foundation work described in the
[implementation sequence](docs/system-architecture.md#implementation-sequence);
until that lands, the app has no working database yet.
