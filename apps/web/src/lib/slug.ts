export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type SlugValidation =
  | { ok: true; slug: string }
  | { ok: false; error: string };

// A slug falls back to `fallback` (e.g. the title or name) when the input is
// blank, so authors can accept the generated value or type their own.
export function validateSlug(input: string, fallback: string): SlugValidation {
  const slug = slugify(input || fallback);
  if (!SLUG_PATTERN.test(slug)) {
    return {
      ok: false,
      error: "The URL slug needs at least one letter or number.",
    };
  }
  return { ok: true, slug };
}
