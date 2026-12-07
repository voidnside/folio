# Research: chronological feed pagination

**Date:** 2026-12-07
**Status:** Direction recorded — cursor pagination from PostgreSQL for v1. See
[system architecture](../system-architecture.md#feeds).

## Question

How should the home feed and the Explore page paginate newest-first lists of
published articles?

## Options considered

### Offset pagination (`LIMIT` / `OFFSET`)

- Simple to implement and understand.
- Degrades as pages get deeper: the database still scans and discards skipped
  rows.
- Unstable while content is published: a new article shifts row positions
  between page requests, so readers can see duplicates or skipped articles.

### Cursor (keyset) pagination

- Each page is keyed by the last item of the previous page, typically the
  `(publishedAt, id)` pair, encoded as an opaque cursor.
- Stable under concurrent publishing: rows do not shift between requests, and
  each query stays an index seek rather than a growing scan.
- Requires the sort order and the composite index to agree, and forbids
  arbitrary page-jumping — acceptable for a newest-first feed.

### Precomputed timeline / feed service

- A fan-out pipeline (timeline table or separate feed service) serves reads
  from precomputed rows.
- Best read performance at large scale, at the cost of write amplification,
  consistency handling, and operational complexity.
- Explicitly out of scope for v1 per the product brief.

## Outcome

Both feeds use cursor pagination against PostgreSQL in v1:

- **Home feed:** published posts by the followed-author set, ordered by
  `(publishedAt, id)` descending.
- **Explore:** all published posts, ordered by `(publishedAt, id)`
  descending.

Revisit precomputation only if the followed-author query or its index stops
scaling — for example when follow counts or feed volume make the fan-in query
too slow.
