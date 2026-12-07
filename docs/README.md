# Social Blogging documentation

Documentation for the Social Blogging project. The v1 implementation sequence is
complete — all five steps (foundation/auth, content management, public
pages, social/feeds, hardening) are implemented and verified — while the
open product decisions continue to settle alongside the docs.

## Documents

- [Product brief](./product-brief.md) — vision, v1 scope, product behavior,
  routes, and the open product decisions.
- [System architecture](./system-architecture.md) — accepted decisions,
  runtime shape, authentication, feeds, safeguards, and the implementation
  sequence.
- [Data model](./data-model.md) — entities, constraints, proposed indexes,
  and the decisions that would change the schema.
- [Content lifecycle](./content-lifecycle.md) — draft/publish invariants,
  editing and slug-change consequences, and the required test cases.

## Research

- [Self-hosted auth libraries](./research/auth-library-comparison.md) —
  Better Auth vs Auth.js vs hand-rolled auth, and why Better Auth was picked.
- [Feed pagination](./research/feed-pagination.md) — cursor vs offset vs
  precomputed feeds for the v1 chronological feeds.
- [Markdown rendering](./research/markdown-rendering.md) — server-side
  rendering options and raw-HTML/XSS handling.
- [Local database](./research/local-database-choice.md) — embedded
  PostgreSQL vs Docker vs SQLite for development.
- [Session caching](./research/session-caching-next16.md) — reading Better
  Auth sessions with Cache Components enabled in Next.js 16.

## Archive

- [Initial architecture draft](./archive/architecture.md) — the original
  combined product and architecture document, kept for history.
