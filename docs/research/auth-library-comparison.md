# Research: self-hosted authentication libraries

**Date:** 2026-12-07
**Status:** Decision recorded — Better Auth selected. See
[system architecture](../system-architecture.md#accepted-decisions).

## Question

Which self-hosted library should implement email-and-password sign-in with
email verification for a Next.js App Router application backed by Prisma and
PostgreSQL? Social login is deferred beyond v1.

## Options considered

### Better Auth

- Purpose-built for self-hosted authentication: sign-up/sign-in, sessions,
  email verification, password reset, and plugin-based extensions.
- Official Prisma adapter; the library defines its own auth tables (user,
  session, account, verification) alongside domain data.
- Ships Next.js integration (route-handler helper) and a React client, so the
  browser never talks to the database directly.
- Trade-off: the auth schema and flows are owned by the library, and it is a
  younger project than Auth.js.

### Auth.js (NextAuth)

- Mature and widely used, with strong social-provider coverage.
- The credentials flow does not include a built-in email-verification
  workflow; sessions, verification, and password hashing would largely be
  wired by hand.
- Trade-off: more custom security code for the email/password path that v1
  actually needs.

### Hand-rolled auth

- Full control over schema, sessions, and flows; no library dependency.
- Trade-off: password hashing, session issuing and rotation, verification
  tokens, and reset flows all become this project's own security surface to
  build and maintain.

## Outcome

Better Auth was selected because it provides the exact v1 flow — email and
password with email verification — with the least custom security code and a
first-class Prisma adapter. If social login becomes a requirement later, it
can be reconsidered through Better Auth providers or by re-opening this note.
