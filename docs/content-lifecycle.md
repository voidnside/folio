# Content lifecycle

**Status:** Fully implemented — draft/publish flows, public rendering,
immediate published edits with revision history, unpublish/republish, soft
delete into a restorable trash, and permanent purge with URL tombstones. All
behavior below is enforced by the API and covered by its test suite.

## Invariants

- A draft article is readable only by the owning account. Drafts never appear
  on public routes, in feeds, or on public blog or author pages.
- Soft-deleted content (`deletedAt`) is hidden everywhere — public reads,
  feeds, owner lists — and only restore/purge endpoints can reach it.
- Every create, edit, and publish of a blog or article verifies the session
  and blog ownership on the server, not only in the UI.
- Only published, non-deleted articles with a publication timestamp can appear
  in the home feed or Explore.
- Slugs are unique per blog for articles and unique across the site for blogs;
  the database enforces this, not just form validation.
- Markdown is rendered on the server; raw HTML is disabled (see the
  [Markdown rendering note](./research/markdown-rendering.md)).

## Article states

```text
(new) ──► draft ⇄ published
          (publish sets a fresh date; unpublish clears it)
```

- A new article always starts as a draft.
- Publishing sets the status and the publication timestamp that feed ordering
  uses.
- Unpublishing returns the article to draft and clears the publication
  timestamp; republishing then assigns a new date, so the article returns to
  the top of feeds (settled).

## Drafting

1. An owner creates an article inside one of their blogs from the dashboard.
2. The article is stored with title, slug, excerpt, Markdown body, status
   `draft`, and no publication timestamp.
3. The owner may edit the draft freely; no one else can read it.

## Publishing

1. The owner publishes the article; the API re-checks session and ownership,
   and validates that required fields are present.
2. Status becomes `published` and the publication timestamp is set (only on
   the first publish; each new publish after an unpublish gets a fresh date).
3. The article becomes visible on its public article page, the blog page, the
   author page, Explore, and the home feeds of the author's followers.
4. Followers who have not yet been notified about this article receive a
   new-article notification exactly once.

## Editing a published article

Settled: edits take effect immediately. Every save of a published article
first snapshots the previous text into private revision history, which only
the owner can browse and restore. Restoring a revision snapshots the current
text first, so nothing is lost in either direction. Draft saves create no
revisions.

## Slug changes

Slugs are set once, when the article is created, and cannot be changed in v1
(settled). The redirect question therefore only becomes live if slug editing
is ever introduced.

Open decision: if slugs ever become editable, whether changing an article's
slug redirects the old URL.

What is already determined: slugs stay unique within the blog, and without a
redirect rule the old URL stops resolving as soon as the slug changes. That
consequence is why the redirect question must be settled before slug editing
ships.

## Deletion

Settled:

- Deleting a blog or article is a **soft delete** into a restorable trash.
  It disappears from public pages, feeds, and the owner's lists.
- Restoring brings it back. Restoring a blog restores each of its articles to
  its own prior state (an article deleted on its own stays deleted).
- **Permanent purge** requires the account password (re-authentication) and
  cannot be undone: the rows, revisions, likes, and related notifications are
  removed. The slug is written to a tombstone forever, so an old URL can
  never point at different content.
- Deleting an account permanently removes all of its content and releases its
  handles (no tombstones are kept for account deletion).

## Related social state

- Likes are removed with the article they reference when it is purged
  (cascade); a soft-deleted article keeps its likes for a possible restore.
- Follows reference an author, not an article, and are unaffected by content
  changes.

## Required test cases

- A draft article's public URL is not resolvable for anonymous visitors or
  signed-in non-owners, and only the owner sees it in the dashboard.
- Feeds and Explore queries exclude drafts even when queried directly by id.
- Publishing makes the article appear on the article page, blog page, author
  page, Explore, and follower feeds — and notifies followers exactly once,
  even across unpublish/republish.
- A non-owner cannot edit, publish, delete, or purge the article through
  direct requests; the API returns 404.
- Duplicate blog slugs, duplicate article slugs within a blog, and reuse of a
  purged slug are rejected by the database or tombstone checks.
- Soft-deleted content is absent from public reads and owner listings, and
  restore returns it with its prior state.
- Purge without the correct password is rejected.
- Publishing twice and editing create revision snapshots exactly where
  expected (published saves only); restore snapshots the replaced content.
- Raw HTML embedded in Markdown does not execute as script when rendered.
