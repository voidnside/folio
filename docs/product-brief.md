# Product brief

**Status:** Initial direction; product rules beyond the v1 scope below are not
yet finalized.

## Vision

Social Blogging is a social publishing network centered on long-form blog articles. People
can own multiple blogs, publish articles, follow authors, and read a feed of
writing from those authors.

## Audience and platform

- Web application. Public pages are readable without signing in.
- An account can own multiple blogs; v1 blogs are single-owner, with no teams
  or role management.
- Sign-in is required to follow an author or like an article.

## V1 scope

### Included

- An account can own multiple blogs.
- Blog owners can create and manage Markdown articles.
- Articles have a title, slug, excerpt, and draft or published state.
- Public blog, article, and author pages.
- A chronological home feed containing published articles by followed authors.
- An Explore page showing recent public articles.
- Readers can follow authors and like articles.
- Blog ownership is single-owner in v1; no teams or role management.

### Out of scope for the first release

- Comments and short-form posts.
- Team collaboration and invitations.
- Search, tags, recommendations, and ranked feeds.
- Custom domains and custom themes.
- A separate feed service or precomputed feed pipeline.

## Product behavior

- Public pages are readable without signing in.
- Sign-in is required to follow an author or like an article.
- A user's followed-author feed includes that author's published articles
  across all of their blogs.
- The home feed and Explore feed are ordered by publication time, newest
  first.
- The initial feed can be queried from PostgreSQL; use cursor pagination.
- Only published articles are publicly readable. Owners can manage their own
  blogs and articles.
- Sign-in uses email and password with email verification. Social login is
  deferred beyond v1.
- Handles identify authors at `/@{handle}`: 3–24 characters of lowercase
  letters, digits, and underscores, stored lowercase. Handles are unique and
  owners can change theirs.
- Blog and article slugs are set when the content is created (auto-generated
  from the name or title, adjustable for blogs before saving) and don't
  change afterwards.
- An article's excerpt is optional; publishing with an empty excerpt uses the
  first ~200 characters of the body.
- Like counts are public on the article page; liking itself requires
  sign-in.
- The home feed (`/feed`) requires sign-in; Explore (`/explore`) is public.
- Changing a handle keeps the old `/@{handle}` URL working: it redirects to
  the current handle, and the old handle stays reserved until the account is
  deleted.
- Published-article edits take effect immediately; every published save keeps
  the previous text in private revision history the owner can restore.
- Owners can unpublish an article (it returns to draft); republishing gives it
  a new publication date and returns it to the top of feeds.
- Deleting a blog or article moves it to a restorable trash. Restoring a blog
  restores each article's prior state. Permanent purge needs the account
  password and leaves a URL tombstone so the slug can never be reused.
- Sessions last 30 days and roll forward with activity; account settings list
  active devices and let the owner revoke one or all others (IP addresses are
  never shown).
- The web inbox records new followers, article likes, and newly published
  articles; unread likes of one article group into a single item, and opening
  it marks it read. There is no device push in v1.

## Routes

| Route | Purpose |
| --- | --- |
| `/feed` | Feed from followed authors |
| `/explore` | Recent public articles |
| `/@{handle}` | Author profile |
| `/b/{blogSlug}` | Public blog |
| `/b/{blogSlug}/{postSlug}` | Public article |
| `/dashboard` | Blog and article management |

These are proposed route shapes and may change during implementation.

## First-release milestones

The build order is tracked in the
[implementation sequence](./system-architecture.md#implementation-sequence).
In product terms, each milestone delivers:

1. **Accounts** — a person can sign up with email and password, verify their
   email, sign in, and keep a stable author identity.
2. **Blogs and articles** — an owner can create blogs, write Markdown
   articles, save drafts, and publish.
3. **Public reading** — anyone can read author, blog, and article pages
   without an account; drafts stay hidden.
4. **Social reading** — signed-in readers can follow authors and like
   articles, and the home feed and Explore page list published articles,
   newest first.
5. **Hardening** — validation, access-control tests, metadata, and
   accessibility checks.

## Later capabilities

These items are deferred from v1. No design decisions have been recorded for
them yet; they show where the product is expected to grow:

- Comments and short-form posts.
- Search, tags, recommendations, and ranked feeds beyond the chronological
  Explore page.
- Mobile push notifications (the web inbox exists; device delivery is
  deferred).
- Team blogs: invitations and roles beyond single ownership.
- Custom domains and custom themes.
- A precomputed feed pipeline, to be revisited only if the direct database
  query stops scaling (see the
  [feed pagination note](./research/feed-pagination.md)).

## Success criteria

The first release is useful when:

- An owner can create a blog and publish a Markdown article, and a reader can
  open that article without an account.
- Drafts never appear on public routes, in feeds, or to other accounts.
- A signed-in reader can follow an author, like an article, and see a
  chronological feed of published writing from the authors they follow.
- Explore shows recent public articles without requiring sign-in.
- Every write against a blog is limited to that blog's owner.

Validation errors and access denials should be reported clearly rather than
failing silently.

## Open decisions

These decisions are intentionally not treated as settled:

- Whether articles support cover and inline images in v1.
- Report/block behavior for a public social platform (deferred until a
  public launch; the local demo has neither).
- Blog customization of blogs in v1 (name and description are the only
  editable fields today).
- Whether changing a post slug creates a redirect (slugs are immutable in
  v1; this matters only if slug editing is ever added).
