# Product and architecture

**Status:** Initial direction; implementation details are not yet finalized.

## Product

Social Blogging is a social publishing network centered on long-form blog articles. People
can own multiple blogs, publish articles, follow authors, and read a feed of
writing from those authors.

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

### Deferred

- Comments and short-form posts.
- Team collaboration and invitations.
- Search, tags, recommendations, and ranked feeds.
- Notifications, custom domains, and custom themes.
- A separate feed service or precomputed feed pipeline.

## Product behavior

- Public pages are readable without signing in.
- Sign-in is required to follow an author or like an article.
- A user's followed-author feed includes that author's published articles across
  all of their blogs.
- The home feed and Explore feed are ordered by publication time, newest first.
- The initial feed can be queried from PostgreSQL; use cursor pagination.
- Only published articles are publicly readable. Owners can manage their own
  blogs and articles.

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

## Proposed technology

- Next.js App Router and TypeScript
- PostgreSQL
- Prisma
- Self-hosted authentication

The specific authentication library and sign-in methods are still undecided.
Implement this as a modular monolith; public pages, the dashboard, and data
access live in one application.

## Conceptual data model

- **User** — account and author identity.
- **Blog** — owned by one user; a user may own multiple blogs.
- **Post** — belongs to a blog and has an author, Markdown body, status, and
  publication timestamp. In v1, the author is the blog owner.
- **AuthorFollow** — a directed relationship from one user to another.
- **Like** — a relationship between a user and a post.

Useful constraints include:

- Blog slugs are unique.
- Post slugs are unique within a blog.
- A user can follow a given author only once.
- A user can like a given post only once.

## Content and access safeguards

- Check blog ownership on every write operation.
- Render Markdown on the server; disable raw HTML or sanitize it.
- Keep drafts private and expose only published articles on public routes and
  feeds.
- Validate follow and like operations against authenticated users.

## Open decisions

These decisions are intentionally not treated as settled:

- Sign-in methods and the specific self-hosted auth library.
- Whether articles support cover and inline images in v1.
- Handle rules, including whether handles can be changed.
- Whether edits to published articles take effect immediately.
- Basic report/block behavior for a public social platform.
- Blog customization, like-count visibility, and deletion behavior.
- Whether changing a post slug creates a redirect.

## Initial implementation sequence

1. Establish the app and database foundation, authentication, and user identity.
2. Add blog and article management, including draft and publish behavior.
3. Build public author, blog, and article pages.
4. Add author follows, likes, the home feed, and Explore.
5. Add validation, access-control tests, metadata, and accessibility checks.
