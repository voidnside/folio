import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";

import { buildApp } from "../src/app";
import { prisma } from "../src/db";

let app: FastifyInstance;
let aliceCookie = "";
let bobCookie = "";
let bobId = "";
let createdBlogId = "";
let draftArticleId = "";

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

beforeAll(async () => {
  app = await buildApp({ logger: false });
  await app.ready();
  aliceCookie = await signIn("alice@example.com", "password123");
  bobCookie = await signIn("bob@example.com", "password123");
  const bob = await prisma.user.findUnique({
    where: { handle: "bob_reads" },
    select: { id: true },
  });
  bobId = bob!.id;
});

afterAll(async () => {
  if (createdBlogId) {
    await prisma.blog
      .delete({ where: { id: createdBlogId } })
      .catch(() => undefined);
  }
  await app.close();
});

describe("owner: blogs", () => {
  it("requires a session", async () => {
    const res = await app.inject({ url: "/api/v1/me/blogs" });
    expect(res.statusCode).toBe(401);
    expect(res.json().error.code).toBe("UNAUTHORIZED");
  });

  it("lists the owner's blogs with article counts", async () => {
    const res = await app.inject({
      url: "/api/v1/me/blogs",
      headers: { cookie: aliceCookie },
    });
    expect(res.statusCode).toBe(200);
    const notes = res
      .json()
      .find((b: { slug: string }) => b.slug === "notes-thoughts");
    expect(notes).toBeTruthy();
    expect(notes.articleCount).toBeGreaterThanOrEqual(3); // incl. the draft
  });

  it("creates a blog with an auto-generated slug", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/me/blogs",
      headers: { cookie: aliceCookie },
      payload: { name: "API Test Blog", slug: "", description: "" },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({
      name: "API Test Blog",
      slug: "api-test-blog",
      description: null,
    });
    createdBlogId = res.json().id;
  });

  it("rejects duplicate blog slugs with the shared error shape", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/me/blogs",
      headers: { cookie: aliceCookie },
      payload: { name: "Duplicate", slug: "api-test-blog" },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error).toMatchObject({
      code: "BAD_REQUEST",
      message: "That blog URL is already in use.",
    });
  });

  it("requires a name", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/me/blogs",
      headers: { cookie: aliceCookie },
      payload: { name: "" },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.message).toBe("Name is required.");
  });

  it("updates name/description but not the slug", async () => {
    const res = await app.inject({
      method: "PATCH",
      url: `/api/v1/me/blogs/${createdBlogId}`,
      headers: { cookie: aliceCookie },
      payload: { name: "API Test Blog Renamed", slug: "hijacked" },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().ok).toBe(true);

    const detail = await app.inject({
      url: `/api/v1/me/blogs/${createdBlogId}`,
      headers: { cookie: aliceCookie },
    });
    expect(detail.json().name).toBe("API Test Blog Renamed");
    expect(detail.json().slug).toBe("api-test-blog"); // slug ignored
  });

  it("404s blogs the user does not own", async () => {
    const aliceBlog = await prisma.blog.findUnique({
      where: { slug: "notes-thoughts" },
      select: { id: true },
    });
    const res = await app.inject({
      url: `/api/v1/me/blogs/${aliceBlog!.id}`,
      headers: { cookie: bobCookie },
    });
    expect(res.statusCode).toBe(404);
  });
});

describe("owner: article lifecycle", () => {
  it("creates a draft with an auto slug", async () => {
    const res = await app.inject({
      method: "POST",
      url: `/api/v1/me/blogs/${createdBlogId}/articles`,
      headers: { cookie: aliceCookie },
      payload: { title: "Lifecycle Piece", slug: "", excerpt: "", body: "" },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().slug).toBe("lifecycle-piece");
    draftArticleId = res.json().id;
  });

  it("returns editor state with blog context", async () => {
    const res = await app.inject({
      url: `/api/v1/me/articles/${draftArticleId}`,
      headers: { cookie: aliceCookie },
    });
    expect(res.statusCode).toBe(200);
    const article = res.json();
    expect(article.status).toBe("DRAFT");
    expect(article.blog.slug).toBe("api-test-blog");
    expect(article.publishedAt).toBeNull();
  });

  it("rejects an empty publish", async () => {
    const res = await app.inject({
      method: "POST",
      url: `/api/v1/me/articles/${draftArticleId}/publish`,
      headers: { cookie: aliceCookie },
      payload: { title: "Lifecycle Piece", body: "   " },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.message).toBe(
      "Add article content before publishing.",
    );
  });

  it("saves a draft", async () => {
    const res = await app.inject({
      method: "PATCH",
      url: `/api/v1/me/articles/${draftArticleId}`,
      headers: { cookie: aliceCookie },
      payload: { title: "Lifecycle Piece", excerpt: "", body: "Draft body" },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().ok).toBe(true);
  });

  it("publishes with an excerpt fallback from the body", async () => {
    const res = await app.inject({
      method: "POST",
      url: `/api/v1/me/articles/${draftArticleId}/publish`,
      headers: { cookie: aliceCookie },
      payload: {
        title: "Lifecycle Piece",
        excerpt: "",
        body: "Published body that is long enough to be excerpted later on.",
      },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ ok: true, status: "PUBLISHED" });

    const article = await prisma.post.findUnique({
      where: { id: draftArticleId },
    });
    expect(article!.status).toBe("PUBLISHED");
    expect(article!.publishedAt).not.toBeNull();
    expect(article!.excerpt).toBe(
      "Published body that is long enough to be excerpted later on.",
    );
  });

  it("edits a published article immediately (settled rule)", async () => {
    const res = await app.inject({
      method: "PATCH",
      url: `/api/v1/me/articles/${draftArticleId}`,
      headers: { cookie: aliceCookie },
      payload: {
        title: "Lifecycle Piece (edited)",
        excerpt: "updated excerpt",
        body: "Edited live body",
      },
    });
    expect(res.statusCode).toBe(200);

    const article = await prisma.post.findUnique({
      where: { id: draftArticleId },
    });
    expect(article!.title).toBe("Lifecycle Piece (edited)");
    expect(article!.status).toBe("PUBLISHED");
  });

  it("unpublishes back to draft with a cleared publication date", async () => {
    const before = await prisma.post.findUnique({
      where: { id: draftArticleId },
      select: { publishedAt: true },
    });
    const res = await app.inject({
      method: "POST",
      url: `/api/v1/me/articles/${draftArticleId}/unpublish`,
      headers: { cookie: aliceCookie },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().status).toBe("DRAFT");

    const article = await prisma.post.findUnique({
      where: { id: draftArticleId },
      select: { status: true, publishedAt: true },
    });
    expect(article!.status).toBe("DRAFT");
    expect(article!.publishedAt).toBeNull();
    expect(before!.publishedAt).not.toBeNull();
  });

  it("republishing sets a fresh publication date", async () => {
    await app.inject({
      method: "POST",
      url: `/api/v1/me/articles/${draftArticleId}/publish`,
      headers: { cookie: aliceCookie },
      payload: {
        title: "Lifecycle Piece (edited)",
        excerpt: "updated excerpt",
        body: "Edited live body",
      },
    });
    const article = await prisma.post.findUnique({
      where: { id: draftArticleId },
      select: { status: true, publishedAt: true },
    });
    expect(article!.status).toBe("PUBLISHED");
    expect(article!.publishedAt).not.toBeNull();
  });

  it("requires a title", async () => {
    const res = await app.inject({
      method: "PATCH",
      url: `/api/v1/me/articles/${draftArticleId}`,
      headers: { cookie: aliceCookie },
      payload: { title: "", body: "x" },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.message).toBe("Title is required.");
  });
});

describe("owner: authorization", () => {
  it("404s other users' articles for read and mutation", async () => {
    const read = await app.inject({
      url: `/api/v1/me/articles/${draftArticleId}`,
      headers: { cookie: bobCookie },
    });
    expect(read.statusCode).toBe(404);

    const save = await app.inject({
      method: "PATCH",
      url: `/api/v1/me/articles/${draftArticleId}`,
      headers: { cookie: bobCookie },
      payload: { title: "hijacked", body: "x" },
    });
    expect(save.statusCode).toBe(404);

    const publish = await app.inject({
      method: "POST",
      url: `/api/v1/me/articles/${draftArticleId}/unpublish`,
      headers: { cookie: bobCookie },
    });
    expect(publish.statusCode).toBe(404);
  });
});

describe("social: follows and likes", () => {
  let draftId = "";

  beforeAll(async () => {
    const draft = await prisma.post.findFirst({
      where: { status: "DRAFT", blog: { slug: "notes-thoughts" } },
      select: { id: true },
    });
    draftId = draft!.id;
  });

  it("PUT follow is idempotent and DELETE removes it", async () => {
    const follow = await app.inject({
      method: "PUT",
      url: `/api/v1/me/follows/${bobId}`,
      headers: { cookie: aliceCookie },
    });
    expect(follow.statusCode).toBe(200);
    expect(follow.json()).toEqual({ following: true });

    const again = await app.inject({
      method: "PUT",
      url: `/api/v1/me/follows/${bobId}`,
      headers: { cookie: aliceCookie },
    });
    expect(again.statusCode).toBe(200);
    expect(again.json()).toEqual({ following: true });

    // Batched viewer state reflects the follow.
    const rel = await app.inject({
      url: `/api/v1/me/relationships?authorIds=${bobId}`,
      headers: { cookie: aliceCookie },
    });
    expect(rel.json().followingAuthorIds).toContain(bobId);

    const unfollow = await app.inject({
      method: "DELETE",
      url: `/api/v1/me/follows/${bobId}`,
      headers: { cookie: aliceCookie },
    });
    expect(unfollow.json()).toEqual({ following: false });

    const relAfter = await app.inject({
      url: `/api/v1/me/relationships?authorIds=${bobId}`,
      headers: { cookie: aliceCookie },
    });
    expect(relAfter.json().followingAuthorIds).not.toContain(bobId);
  });

  it("rejects following yourself", async () => {
    const alice = await prisma.user.findUnique({
      where: { handle: "alice_writes" },
      select: { id: true },
    });
    const res = await app.inject({
      method: "PUT",
      url: `/api/v1/me/follows/${alice!.id}`,
      headers: { cookie: aliceCookie },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.message).toBe("You cannot follow yourself.");
  });

  it("PUT like is idempotent; drafts cannot be liked", async () => {
    const published = await prisma.post.findFirst({
      where: { status: "PUBLISHED", blog: { slug: "notes-thoughts" } },
      select: { id: true },
      orderBy: { createdAt: "asc" },
    });

    const like = await app.inject({
      method: "PUT",
      url: `/api/v1/me/likes/${published!.id}`,
      headers: { cookie: aliceCookie },
    });
    expect(like.json()).toEqual({ liked: true });

    const again = await app.inject({
      method: "PUT",
      url: `/api/v1/me/likes/${published!.id}`,
      headers: { cookie: aliceCookie },
    });
    expect(again.json()).toEqual({ liked: true });

    const rel = await app.inject({
      url: `/api/v1/me/relationships?postIds=${published!.id}`,
      headers: { cookie: aliceCookie },
    });
    expect(rel.json().likedArticleIds).toContain(published!.id);

    const unlike = await app.inject({
      method: "DELETE",
      url: `/api/v1/me/likes/${published!.id}`,
      headers: { cookie: aliceCookie },
    });
    expect(unlike.json()).toEqual({ liked: false });

    const draftLike = await app.inject({
      method: "PUT",
      url: `/api/v1/me/likes/${draftId}`,
      headers: { cookie: aliceCookie },
    });
    expect(draftLike.statusCode).toBe(404);
  });
});

describe("account: handle changes", () => {
  it("accepts the current handle as a no-op", async () => {
    const res = await app.inject({
      method: "PATCH",
      url: "/api/v1/me/handle",
      headers: { cookie: aliceCookie },
      payload: { handle: "alice_writes" },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ handle: "alice_writes" });
  });

  it("rejects invalid handles", async () => {
    const res = await app.inject({
      method: "PATCH",
      url: "/api/v1/me/handle",
      headers: { cookie: aliceCookie },
      payload: { handle: "Bad Handle!" },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.message).toContain("3–24 characters");
  });

  it("rejects handles taken by another user", async () => {
    const res = await app.inject({
      method: "PATCH",
      url: "/api/v1/me/handle",
      headers: { cookie: aliceCookie },
      payload: { handle: "bob_reads" },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.message).toBe("That handle is already taken.");
  });
});
