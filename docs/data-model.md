# Data model

**Status:** Conceptual model. The physical schema is managed by Prisma and is
not yet finalized.

## Storage rules

- One PostgreSQL database holds all v1 data, including authentication data.
- Only published articles are publicly readable; drafts are visible only to
  the owning account.
- Every write against a blog or article checks ownership on the server.
- Follow and like operations require an authenticated user.

## Logical entities

### `User`

- Account and author identity: id, name, email (unique), email-verified flag,
  handle, created and updated timestamps.
- `handle` backs the `/@{handle}` author route and is unique: 3–24
  characters of lowercase letters, digits, and underscores, stored lowercase.
  Owners may change their handle.
- Authentication storage — sessions, credential records, and verification
  tokens — lives in tables managed by Better Auth and references this same
  user record. There is no separate auth user.

### `Blog`

- Owned by exactly one `User`; an account may own multiple blogs.
- Fields: id, name, slug, optional description, owner, timestamps,
  `deletedAt` (soft delete; null while active).
- Slugs are unique across the site. Purging a blog reserves its slug in
  `BlogSlugTombstone` forever.

### `Post`

- Belongs to one `Blog` and has an `author`; in v1 the author is the blog
  owner.
- Fields: id, title, slug, excerpt, Markdown body, status (`draft` or
  `published`), optional publication timestamp, created and updated
  timestamps.
- Slugs are unique within a blog.
- A post is publicly readable only when its status is `published` and it
  is not soft-deleted (`deletedAt` null).
- Purging a post reserves `(blogSlug, slug)` in `PostSlugTombstone`.

### `AuthorFollow`

- A directed relationship from one user (follower) to another (following).
- A user can follow a given author only once.

### `Like`

- A relationship between a user and a post.
- A user can like a given post only once.

### PostRevision

- Snapshot of a post's previous title/excerpt/body, written when a
  `published` post is saved (and when a revision is restored, snapshotting
  the content being replaced). Cascade-deleted with the post.

### HandleAlias

- `fromHandle` (unique) → user. Written when the owner changes handle so the
  old `/@handle` URL keeps redirecting; the handle stays reserved. Released
  (cascade) when the account is deleted.

### BlogSlugTombstone / PostSlugTombstone

- Written on permanent purge: `slug` (blog, globally unique) and
  `(blogSlug, slug)` (post). They have no foreign keys — they outlive the
  content they came from — and block slug reuse forever.

### Notification

- One row per event: recipient (`userId`), `type` (FOLLOW | LIKE | ARTICLE),
  optional `actor` and `article`, `readAt`.
- Unread LIKE events for the same article are grouped at read time into one
  inbox item; ARTICLE events fan out to followers on first publish.

## Useful constraints

- Blog slugs are unique.
- Post slugs are unique within a blog.
- A user can follow a given author only once.
- A user can like a given post only once.

## Supporting indexes (proposed)

- Both feeds sort published posts newest first, by `(publishedAt, id)`. The
  home feed restricts that ordering to an author set; Explore does not.
  Composite indexes matching those orderings should be added alongside the
  feed queries.
- Follow and like uniqueness is enforced with composite unique indexes on
  `(follower, following)` and `(user, post)`.

## Open decisions that change this model

> Settled rules now encoded above: published edits create revisions; deletion
> is soft with permanent purge plus tombstones; handles redirect via aliases;
> like counts are public.

- Images in v1 — cover and inline images would add media fields or a media
  table.
- Report/block — would add relationship tables and possibly post visibility
  rules.
- Slug-change redirects — would need an alias or redirect table if old article
  URLs must keep working.

- Blog customization — whether blogs gain theme or appearance fields.

Remaining open decisions are recorded in the
[product brief](./product-brief.md#open-decisions).

## Schema management

- The Prisma schema is the source of truth for the physical schema.
- Local development applies the schema to the embedded PostgreSQL server;
  versioned migrations are introduced before deployment.
