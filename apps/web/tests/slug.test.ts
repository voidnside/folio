import { describe, expect, it } from "vitest";
import { slugify, validateSlug } from "@/lib/slug";

describe("slugify", () => {
  it("lowercases and hyphenates", () => {
    expect(slugify("Hello World!")).toBe("hello-world");
    expect(slugify("  Multiple   Spaces  ")).toBe("multiple-spaces");
  });

  it("strips leading and trailing hyphens", () => {
    expect(slugify("--edge--cases--")).toBe("edge-cases");
    expect(slugify("!!!")).toBe("");
  });

  it("truncates to 60 characters on a hyphen boundary", () => {
    const slug = slugify("a".repeat(80));
    expect(slug.length).toBeLessThanOrEqual(60);
    expect(slug).toBe("a".repeat(60));
  });
});

describe("validateSlug", () => {
  it("falls back to the provided title or name when blank", () => {
    expect(validateSlug("", "My Title")).toEqual({
      ok: true,
      slug: "my-title",
    });
  });

  it("uses an explicit slug when given", () => {
    expect(validateSlug("Custom Slug", "ignored")).toEqual({
      ok: true,
      slug: "custom-slug",
    });
  });

  it("rejects input that reduces to nothing", () => {
    expect(validateSlug("!!!", "!!!").ok).toBe(false);
    expect(validateSlug("", "").ok).toBe(false);
  });
});
