import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";

import { buildApp } from "../src/app";
import { prisma } from "../src/db";

let app: FastifyInstance;

beforeAll(async () => {
  app = await buildApp({ logger: false });
  await app.ready();
});

afterAll(async () => {
  await app.close();
});

async function signIn(email: string, password: string): Promise<string> {
  const res = await app.inject({
    method: "POST",
    url: "/api/auth/sign-in/email",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
    },
    payload: { email, password },
  });
  expect(res.statusCode).toBe(200);
  const setCookie = res.headers["set-cookie"];
  const cookies = Array.isArray(setCookie) ? setCookie : [setCookie];
  const session = cookies.find((c) => c?.includes("session_token"));
  expect(session).toBeTruthy();
  return session!.split(";")[0]!;
}

describe("health and contract", () => {
  it("reports liveness", async () => {
    const res = await app.inject({ url: "/api/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({
      ok: true,
      service: "social-blogging-api",
    });
  });

  it("publishes an OpenAPI document with /api/v1 paths", async () => {
    const res = await app.inject({ url: "/api/openapi.json" });
    expect(res.statusCode).toBe(200);
    const doc = res.json();
    expect(doc.paths["/api/v1/authors/{handle}"]).toBeTruthy();
    expect(doc.paths["/api/v1/explore"]).toBeTruthy();
    expect(doc.paths["/api/v1/feed"]).toBeTruthy();
  });

  it("uses the shared error shape for unknown routes", async () => {
    const res = await app.inject({ url: "/api/v1/does-not-exist" });
    expect(res.statusCode).toBe(404);
    expect(res.json().error.code).toBe("NOT_FOUND");
  });
});

describe("public reads", () => {
  it("returns the author profile with follower and published-article counts", async () => {
    const res = await app.inject({ url: "/api/v1/authors/alice_writes" });
    expect(res.statusCode).toBe(200);
    const profile = res.json();
    expect(profile.handle).toBe("alice_writes");
    expect(profile.followerCount).toBeGreaterThanOrEqual(1);
    const blog = profile.blogs.find((b: { slug: string }) => b.slug === "notes-thoughts");
    expect(blog).toBeTruthy();
    expect(blog.publishedArticleCount).toBeGreaterThanOrEqual(1);
  });

  it("404s unknown authors with the shared error shape", async () => {
    const res = await app.inject({ url: "/api/v1/authors/no_such_person" });
    expect(res.statusCode).toBe(404);
    expect(res.json().error.code).toBe("NOT_FOUND");
  });

  it("returns blog detail with its owner", async () => {
    const res = await app.inject({ url: "/api/v1/blogs/notes-thoughts" });
    expect(res.statusCode).toBe(200);
    expect(res.json().owner.handle).toBe("alice_writes");
  });

  it("lists only published articles in a blog", async () => {
    const res = await app.inject({
      url: "/api/v1/blogs/notes-thoughts/articles",
    });
    expect(res.statusCode).toBe(200);
    const slugs = res.json().items.map((a: { slug: string }) => a.slug);
    expect(slugs).toContain("hello-world");
    expect(slugs).toContain("xss-test");
    expect(slugs).not.toContain("draft-two");
  });

  it("returns article detail with markdown and like count", async () => {
    const res = await app.inject({
      url: "/api/v1/blogs/notes-thoughts/articles/hello-world",
    });
    expect(res.statusCode).toBe(200);
    const article = res.json();
    expect(article.bodyMarkdown).toContain("Hello World");
    expect(typeof article.likeCount).toBe("number");
    expect(article.author.handle).toBe("alice_writes");
  });

  it("hides drafts behind the same 404 as unknown articles", async () => {
    const res = await app.inject({
      url: "/api/v1/blogs/notes-thoughts/articles/draft-two",
    });
    expect(res.statusCode).toBe(404);
  });

  it("404s unknown blogs", async () => {
    const res = await app.inject({ url: "/api/v1/blogs/no-such-blog" });
    expect(res.statusCode).toBe(404);
  });

  it("serves explore newest-first without drafts", async () => {
    const res = await app.inject({ url: "/api/v1/explore" });
    expect(res.statusCode).toBe(200);
    const items = res.json().items as Array<{
      slug: string;
      publishedAt: string | null;
      likeCount: number;
    }>;
    expect(items.length).toBeGreaterThan(0);
    expect(items.some((a) => a.slug === "draft-two")).toBe(false);
    const times = items.map((a) => a.publishedAt);
    expect(times).toEqual([...times].sort().reverse());
    expect(items.every((a) => typeof a.likeCount === "number")).toBe(true);
  });
});

describe("authenticated feed", () => {
  it("requires a session", async () => {
    const res = await app.inject({ url: "/api/v1/feed" });
    expect(res.statusCode).toBe(401);
    expect(res.json().error.code).toBe("UNAUTHORIZED");
  });

  it("returns only followed authors' published articles", async () => {
    const cookie = await signIn("bob@example.com", "password123");
    const res = await app.inject({
      url: "/api/v1/feed",
      headers: { cookie },
    });
    expect(res.statusCode).toBe(200);
    const page = res.json();
    // Bob follows Alice; every returned item must be hers.
    expect(
      page.items.every(
        (a: { author: { handle: string } }) =>
          a.author.handle === "alice_writes",
      ),
    ).toBe(true);
    expect(
      page.items.some((a: { slug: string }) => a.slug === "draft-two"),
    ).toBe(false);
  });
});

describe("cursor pagination", () => {
  const suffix = Date.now().toString(36);
  let ownerId = "";

  beforeAll(async () => {
    const user = await prisma.user.create({
      data: {
        id: `t_cur_${suffix}`,
        name: "Cursor Tester",
        email: `cursor-${suffix}@test.dev`,
        handle: `cur_${suffix}`.slice(0, 24),
      },
    });
    ownerId = user.id;
    const blog = await prisma.blog.create({
      data: {
        name: "Cursor Blog",
        slug: `cursor-blog-${suffix}`,
        ownerId: user.id,
      },
    });
    const base = new Date("2026-02-01T00:00:00Z").getTime();
    for (let i = 1; i <= 22; i++) {
      await prisma.post.create({
        data: {
          title: `Cursor ${i}`,
          slug: `cursor-${i}-${suffix}`,
          body: "b",
          status: "PUBLISHED",
          publishedAt: new Date(base + i * 1000),
          blogId: blog.id,
          authorId: user.id,
        },
      });
    }
    await prisma.post.create({
      data: {
        title: "Hidden",
        slug: `cursor-draft-${suffix}`,
        body: "b",
        status: "DRAFT",
        blogId: blog.id,
        authorId: user.id,
      },
    });
  });

  afterAll(async () => {
    await prisma.user.delete({ where: { id: ownerId } });
  });

  it("pages explore results with the opaque cursor", async () => {
    const first = await app.inject({ url: "/api/v1/explore" });
    expect(first.statusCode).toBe(200);
    const page1 = first.json();
    expect(page1.items).toHaveLength(20);
    expect(page1.nextCursor).toBeTruthy();

    const second = await app.inject({
      url: `/api/v1/explore?cursor=${encodeURIComponent(page1.nextCursor)}`,
    });
    expect(second.statusCode).toBe(200);
    const page2 = second.json();
    expect(page2.items.length).toBeGreaterThan(0);
    expect(page2.items.length).toBeLessThanOrEqual(20);

    const ids1 = new Set(page1.items.map((a: { id: string }) => a.id));
    for (const item of page2.items) {
      expect(ids1.has(item.id)).toBe(false);
    }
    const all = [...page1.items, ...page2.items];
    const times = all.map((a: { publishedAt: string | null }) => a.publishedAt);
    expect(times).toEqual([...times].sort().reverse());
    expect(
      all.some((a: { slug: string }) => a.slug.startsWith("cursor-draft-")),
    ).toBe(false);
  });
});
