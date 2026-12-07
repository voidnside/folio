# Product brief

**Status:** Initial direction; product rules beyond the v1 scope below are not
yet finalized.

## Vision

Ecom is a social publishing network centered on long-form blog articles. People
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
- Notifications, custom domains, and custom themes.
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

## Open decisions

These decisions are intentionally not treated as settled:

- Handle rules, including whether handles can be changed.
- Whether articles support cover and inline images in v1.
- Whether edits to published articles take effect immediately.
- Basic report/block behavior for a public social platform.
- Blog customization, like-count visibility, and deletion behavior.
- Whether changing a post slug creates a redirect.
