# Ecom documentation

Documentation for the Ecom project. The project is in the early implementation
stage: the app foundation is being built while product rules are still being
settled.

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
