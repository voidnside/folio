# Research: Markdown rendering and sanitization

**Date:** 2026-12-07
**Status:** Proposed direction — server-side rendering with raw HTML disabled
or sanitized, as already required by the
[safeguards](../system-architecture.md#content-safeguards). The specific
library has not been chosen.

## Question

How should user-written Markdown article bodies be rendered safely on public
pages?

## Constraints

- Article bodies are user input; rendering them must not allow script
  execution or other cross-site scripting (XSS).
- Public pages must be readable without signing in, and should be server
  rendered for metadata and indexing.
- The v1 scope says Markdown with a title, slug, and excerpt; no rich-text
  editor beyond Markdown is required.

## Options considered

### Server-rendered pipeline that never passes raw HTML

- A Markdown-to-React pipeline (for example react-markdown with GitHub-flavored
  Markdown) that renders to React elements, escaping everything by default and
  never enabling a raw-HTML plugin.
- Raw HTML in the source simply appears as text.
- Trade-off: authors who expect inline HTML embeds do not get them — which
  matches the "disable raw HTML" safeguard.

### Server-rendered pipeline with explicit sanitization

- A classic Markdown-to-HTML string pipeline (for example marked or
  markdown-it) followed by an HTML sanitizer (for example sanitize-html or
  DOMPurify) before the HTML is emitted.
- Allows a controlled subset of HTML while still blocking scripts.
- Trade-off: safety depends on keeping the sanitizer configuration correct;
  a missed tag or attribute is a security bug.

### Allowing raw HTML unsanitized

- Renders whatever the author writes.
- Rejected: stored XSS on a public social platform.

### Client-side rendering of Markdown

- Renders the body in the browser after load.
- Rejected for v1: slower first paint, worse metadata/indexing, and a
  dependency on JavaScript for pages that must be readable without it.

## Outcome

Render Markdown on the server as part of the page, using a pipeline that does
not pass raw HTML through by default (option 1), or one with an explicit
sanitizer (option 2). Both satisfy the safeguard; the trade-off is raw-HTML
embeds versus sanitizer-maintenance risk. The concrete library is chosen when
article management is built (milestone 2) and should be recorded here then.
