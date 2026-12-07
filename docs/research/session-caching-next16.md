# Research: session reads with Next.js Cache Components

**Date:** 2026-12-07
**Status:** Validated during milestone 1 — the plain request-time read
shipped, and sign-out was verified to take effect immediately. The
`use cache: private` helper was not adopted; it remains optional future work
if authenticated navigations need to feel faster.

## Question

The app is scaffolded on Next.js 16 with `cacheComponents: true`. How should
Better Auth sessions be read in pages so that authenticated UI works without
breaking static prerendering or making navigations sluggish?

## What Cache Components changes

- A session read depends on the request cookie, so it cannot be part of the
  prerendered static shell.
- Reading `cookies()` outside a `<Suspense>` boundary is a build error; a
  component that reads the session must sit behind a boundary and stream in.
- A cached function cannot read `cookies()` unless it uses the
  `use cache: private` directive, which keeps the cached result in the
  browser only.

## Options considered

### Plain request-time session read, behind Suspense

- A server helper asks Better Auth for the current session on each render of
  the component that needs it, inside a `<Suspense>` boundary.
- Simplest and always fresh: signing out is reflected on the next render.
- Trade-off: session-dependent UI waits for the request on every navigation,
  so pages feel less instant.

### `use cache: private` session helper

- The Next 16-recommended pattern: the session helper is marked
  `use cache: private`, so it may read cookies and the result is cached in
  the browser with a lifetime (default profile is five minutes stale).
- Enables prefetching and instant navigations for authenticated routes.
- Open question: whether that cached result can show a signed-in user briefly
  after sign-out, until the cache entry expires. This must be validated
  before adopting the pattern; if sign-out lag is visible, fall back to
  plain reads.

### Better Auth cookie cache

- Better Auth can also cache session data in a signed cookie for a short
  time, reducing database lookups inside the library itself.
- Independent of the Next.js caching layer; can be combined with either
  option above. Trade-off: same staleness consideration, inside the auth
  library.

## Route protection split (from the Next.js authentication guide)

- **Optimistic check:** `src/proxy.ts` redirects unauthenticated visitors
  away from `/dashboard` by looking for the session cookie only — no database
  access in the proxy, since it runs on every request.
- **Secure check:** every server action, route handler, and data read
  validates the real session with Better Auth next to the data.

## Outcome

Start with the plain request-time read behind Suspense plus the proxy
optimistic check: correctness first while auth is being built. Validate the
`use cache: private` helper during milestone 1, specifically the sign-out
staleness question, and adopt it only if sign-out remains immediate. Record
the result of that validation in this note.
