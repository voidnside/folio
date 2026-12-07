# Research: local database for development

**Date:** 2026-12-07
**Status:** Decision recorded — embedded PostgreSQL for local development. See
[system architecture](../system-architecture.md#accepted-decisions).

## Question

How should developers run the PostgreSQL database locally, given that
production targets PostgreSQL?

## Environment constraints

- The development machine has no Docker daemon.
- It has no system PostgreSQL installation and no passwordless administrator
  access to install one.
- It does have Node.js and pnpm, which the project already requires.

## Options considered

### Embedded PostgreSQL (npm package)

- Runs real PostgreSQL binaries as a user-space process, started by a project
  script; no Docker, no daemon, no admin rights.
- The same engine as production, so behavior and SQL support match.
- Trade-off: an extra dependency whose package versions track PostgreSQL
  releases as beta-tagged builds, and the database is a separate process the
  developer has to start.

### Dockerized PostgreSQL

- The usual local-Postgres approach, with official images and easy resets.
- Rejected for this environment: Docker is not available on the development
  machine.
- Could still be documented later as an alternative for contributors who do
  have Docker.

### SQLite for development

- Zero setup: the file is created next to the project.
- Rejected: it is not the production engine. Type support, JSON/enum
  behavior, and uniqueness details differ, and the Prisma provider would have
  to switch before deployment, making the dev schema an imperfect copy of the
  real one.

### Remote/shared development database

- A hosted Postgres instance used by all development.
- Not available for this project today; adds network dependency and
  credentials handling for solo local work.

## Outcome

Development uses an embedded PostgreSQL server started by a project script;
production uses PostgreSQL. Keeping one engine everywhere means the dev
schema, uniqueness constraints, and feed queries behave the same as they will
in production. SQLite was rejected specifically to avoid a dev/prod engine
mismatch.
