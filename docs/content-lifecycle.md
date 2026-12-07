# Content lifecycle

**Status:** Draft and publish flows are implemented (milestone 2); public
rendering lands in milestone 3. Editing published articles and deletion
remain open decisions (see the
[product brief](./product-brief.md#open-decisions)).

## Invariants

- A draft article is readable only by the owning account. Drafts never appear
  on public routes, in feeds, or on public blog or author pages.
- Every create, edit, and publish of a blog or article verifies the session
  and blog ownership on the server, not only in the UI.
- Only an article with status `published` and a publication timestamp can
  appear in the home feed or Explore.
- Slugs are unique per blog for articles and unique across the site for
  blogs; the database enforces this, not just form validation.
- Markdown is rendered on the server; raw HTML is disabled or sanitized (see
  the [Markdown rendering note](./research/markdown-rendering.md)).

## Article states

```text
(new) ──► draft ──► published
```

- A new article always starts as a draft.
- Publishing sets the status and the publication timestamp that feed ordering
  uses.
- Whether a published article can return to draft (unpublishing) is not
  specified yet; see "Unspecified transitions" below.

## Drafting

1. An owner creates an article inside one of their blogs from the dashboard.
2. The article is stored with title, slug, excerpt, Markdown body, status
   `draft`, and no publication timestamp.
3. The owner may edit the draft freely; no one else can read it.

## Publishing

1. The owner publishes the article; the server re-checks session and
   ownership, and validates that required fields are present.
2. Status becomes `published` and the publication timestamp is set.
3. The article becomes visible on its public article page, the blog page, the
   author page, Explore, and the home feeds of the author's followers.

## Editing a published article

Open decision: whether edits to a published article take effect immediately
or go through some delay or review. Until that is settled, the dashboard does
not allow editing published articles — only drafts are editable — and this
document does not specify the behavior.

## Slug changes

Slugs are set once, when the article is created, and cannot be changed in v1
(settled). The redirect question below therefore only becomes live if slug
editing is ever introduced.

Open decision: if slugs ever become editable, whether changing an article's
slug redirects the old URL.

What is already determined: slugs stay unique within the blog, and without a
redirect rule the old URL stops resolving as soon as the slug changes. That
consequence is why the redirect question must be settled before slug editing
ships.

## Deletion

Open decision: whether blogs and articles are hard-deleted, soft-deleted, or
archived, and what happens to their URLs, likes, and follows in each case. No
deletion behavior is specified here.

## Related social state

- Likes reference an article, so any future deletion rule must decide what
  happens to likes on removed articles.
- Follows reference an author, not an article, and are unaffected by content
  changes.

## Unspecified transitions

The v1 scope defines the draft and published states, but not every possible
transition. Whether a published article can be unpublished (returned to
draft) is tracked as an open decision in the
[product brief](./product-brief.md#open-decisions); until it is settled, no
unpublishing behavior should be implemented.

## Required test cases

- A draft article's public URL is not resolvable for anonymous visitors or
  signed-in non-owners, and only the owner sees it in the dashboard.
- Feeds and Explore queries exclude drafts even when queried directly by id.
- Publishing makes the article appear on the article page, blog page, author
  page, Explore, and follower feeds.
- A non-owner cannot edit or publish the article through direct requests;
  the server rejects the write.
- Duplicate blog slugs and duplicate article slugs within a blog are rejected
  by the database.
- Raw HTML embedded in Markdown does not execute as script when rendered.
