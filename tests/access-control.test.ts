import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  getOwnedBlog,
  getOwnedPost,
} from "@/lib/blogs";
import {
  getExplorePage,
  getFeedPage,
  getLikeCount,
  hasLiked,
  isFollowing,
} from "@/lib/social";
import {
  getPublicAuthor,
  getPublicBlog,
  getPublicPost,
} from "@/lib/public";

// Integration tests against the embedded Postgres (`pnpm db:start`).
// Everything runs with uniquely-suffixed rows and cascades away in
// afterAll by deleting the test users.

const suffix = `${Date.now().toString(36)}`;
const handleAlice = `t_alice_${suffix}`.slice(0, 24);
const handleBob = `t_bob_${suffix}`.slice(0, 24);
const handleEve = `t_eve_${suffix}`.slice(0, 24);

let alice: { id: string };
let bob: { id: string };
let eve: { id: string };
let aliceBlog: { id: string; slug: string };
let bobBlog: { id: string; slug: string };
let published: { id: string; slug: string };

beforeAll(async () => {
  // Better Auth generates user ids itself, so direct inserts must supply one.
  alice = await prisma.user.create({
    data: {
      id: `t_alice_${suffix}`,
      name: "Test Alice",
      email: `t-alice-${suffix}@test.dev`,
      handle: handleAlice,
    },
  });
  bob = await prisma.user.create({
    data: {
      id: `t_bob_${suffix}`,
      name: "Test Bob",
      email: `t-bob-${suffix}@test.dev`,
      handle: handleBob,
    },
  });
  eve = await prisma.user.create({
    data: {
      id: `t_eve_${suffix}`,
      name: "Test Eve",
      email: `t-eve-${suffix}@test.dev`,
      handle: handleEve,
    },
  });

  aliceBlog = await prisma.blog.create({
    data: { name: "Alice Blog", slug: `t-alice-blog-${suffix}`, ownerId: alice.id },
  });
  bobBlog = await prisma.blog.create({
    data: { name: "Bob Blog", slug: `t-bob-blog-${suffix}`, ownerId: bob.id },
  });

  published = await prisma.post.create({
    data: {
      title: "Published post",
      slug: "published-post",
      body: "body",
      status: "PUBLISHED",
      publishedAt: new Date("2026-01-02T00:00:00Z"),
      blogId: aliceBlog.id,
      authorId: alice.id,
    },
  });
  await prisma.post.create({
    data: {
      title: "Draft post",
      slug: "draft-post",
      body: "secret",
      status: "DRAFT",
      blogId: aliceBlog.id,
      authorId: alice.id,
    },
  });
});

afterAll(async () => {
  // Cascades blogs, posts, follows, likes, and sessions.
  await prisma.user.deleteMany({
    where: { id: { in: [alice.id, bob.id, eve.id] } },
  });
});

describe("ownership checks", () => {
  it("lets the owner read their blog", async () => {
    const blog = await getOwnedBlog(aliceBlog.id, alice.id);
    expect(blog.slug).toBe(aliceBlog.slug);
    expect(blog.posts).toHaveLength(2);
  });

  it("hides a blog from a non-owner (404)", async () => {
    await expect(getOwnedBlog(aliceBlog.id, bob.id)).rejects.toThrow();
  });

  it("hides an owned post from a non-owner (404)", async () => {
    await expect(getOwnedPost(published.id, aliceBlog.id, bob.id)).rejects.toThrow();
  });

  it("rejects a post id that belongs to another blog", async () => {
    await expect(getOwnedPost(published.id, bobBlog.id, alice.id)).rejects.toThrow();
  });
});

describe("public reads never expose drafts", () => {
  it("returns null for unknown blogs", async () => {
    expect(await getPublicBlog("does-not-exist")).toBeNull();
  });

  it("lists only published posts on the public blog page", async () => {
    const blog = await getPublicBlog(aliceBlog.slug);
    expect(blog).not.toBeNull();
    expect(blog!.posts.map((p) => p.slug)).toEqual(["published-post"]);
  });

  it("serves a published post", async () => {
    const post = await getPublicPost(aliceBlog.slug, "published-post");
    expect(post).not.toBeNull();
    expect(post!.author.handle).toBe(handleAlice);
  });

  it("returns null for a draft, even with the correct blog slug", async () => {
    expect(await getPublicPost(aliceBlog.slug, "draft-post")).toBeNull();
  });

  it("returns null when the blog slug does not match", async () => {
    expect(await getPublicPost(bobBlog.slug, "published-post")).toBeNull();
  });

  it("returns null for unknown authors", async () => {
    expect(await getPublicAuthor("no_such_handle")).toBeNull();
  });

  it("shows only published posts on the author page", async () => {
    const author = await getPublicAuthor(handleAlice);
    expect(author).not.toBeNull();
    expect(author!.posts.map((p) => p.slug)).toEqual(["published-post"]);
    expect(author!.blogs.map((b) => b.slug)).toContain(aliceBlog.slug);
  });
});

describe("uniqueness constraints", () => {
  it("rejects duplicate blog slugs", async () => {
    await expect(
      prisma.blog.create({
        data: { name: "Dup", slug: aliceBlog.slug, ownerId: bob.id },
      }),
    ).rejects.toMatchObject({ code: "P2002" });
  });

  it("rejects duplicate post slugs within a blog but allows them across blogs", async () => {
    await expect(
      prisma.post.create({
        data: {
          title: "Dup",
          slug: "published-post",
          body: "x",
          blogId: aliceBlog.id,
          authorId: alice.id,
        },
      }),
    ).rejects.toMatchObject({ code: "P2002" });

    const other = await prisma.post.create({
      data: {
        title: "Same slug other blog",
        slug: "published-post",
        body: "x",
        status: "PUBLISHED",
        publishedAt: new Date("2026-01-03T00:00:00Z"),
        blogId: bobBlog.id,
        authorId: bob.id,
      },
    });
    expect(other.id).toBeTruthy();
    await prisma.post.delete({ where: { id: other.id } });
  });

  it("rejects duplicate handles", async () => {
    await expect(
      prisma.user.create({
        data: {
          id: `t_dup_${suffix}`,
          name: "Dup",
          email: `dup-${suffix}@test.dev`,
          handle: handleAlice,
        },
      }),
    ).rejects.toMatchObject({ code: "P2002" });
  });
});

describe("follows", () => {
  it("creates, detects, and removes a follow exactly once", async () => {
    expect(await isFollowing(bob.id, alice.id)).toBe(false);
    await prisma.authorFollow.create({
      data: { followerId: bob.id, followingId: alice.id },
    });
    expect(await isFollowing(bob.id, alice.id)).toBe(true);

    await expect(
      prisma.authorFollow.create({
        data: { followerId: bob.id, followingId: alice.id },
      }),
    ).rejects.toMatchObject({ code: "P2002" });

    await prisma.authorFollow.deleteMany({
      where: { followerId: bob.id, followingId: alice.id },
    });
    expect(await isFollowing(bob.id, alice.id)).toBe(false);
  });

  it("removes follows when the target user is deleted (cascade)", async () => {
    await prisma.authorFollow.create({
      data: { followerId: bob.id, followingId: eve.id },
    });
    await prisma.user.delete({ where: { id: eve.id } });
    expect(await isFollowing(bob.id, eve.id)).toBe(false);
  });
});

describe("likes", () => {
  it("likes a post once and reports the count", async () => {
    expect(await hasLiked(bob.id, published.id)).toBe(false);
    expect(await getLikeCount(published.id)).toBe(0);

    await prisma.like.create({ data: { userId: bob.id, postId: published.id } });
    expect(await hasLiked(bob.id, published.id)).toBe(true);
    expect(await getLikeCount(published.id)).toBe(1);

    await expect(
      prisma.like.create({ data: { userId: bob.id, postId: published.id } }),
    ).rejects.toMatchObject({ code: "P2002" });

    await prisma.like.deleteMany({
      where: { userId: bob.id, postId: published.id },
    });
    expect(await getLikeCount(published.id)).toBe(0);
  });
});

describe("feed queries", () => {
  const base = new Date("2026-02-01T00:00:00Z").getTime();
  const bulkIds: string[] = [];

  beforeAll(async () => {
    // 22 published posts so pagination has more than one page.
    for (let i = 1; i <= 22; i++) {
      const post = await prisma.post.create({
        data: {
          title: `Bulk ${i}`,
          slug: `bulk-${i}-${suffix}`,
          body: "b",
          status: "PUBLISHED",
          publishedAt: new Date(base + i * 1000),
          blogId: aliceBlog.id,
          authorId: alice.id,
        },
      });
      bulkIds.push(post.id);
    }
    await prisma.authorFollow.create({
      data: { followerId: bob.id, followingId: alice.id },
    });
  });

  afterAll(async () => {
    await prisma.post.deleteMany({ where: { id: { in: bulkIds } } });
  });

  it("returns the followed author's published posts, newest first, without drafts", async () => {
    const page = await getFeedPage(bob.id, null);
    expect(page.items.length).toBe(20);
    expect(page.nextCursor).not.toBeNull();

    const times = page.items.map((p) => p.publishedAt!.getTime());
    expect(times).toEqual([...times].sort((a, b) => b - a));
    expect(page.items.some((p) => p.slug === "draft-post")).toBe(false);
    // Newest is Bulk 22 (2026-02-01T00:00:22Z).
    expect(page.items[0]!.slug).toBe(`bulk-22-${suffix}`);
  });

  it("pages through with the cursor without gaps or overlaps", async () => {
    const first = await getFeedPage(bob.id, null);
    const second = await getFeedPage(
      bob.id,
      first.nextCursor
        ? decodeTestCursor(first.nextCursor)
        : null,
    );
    expect(second.items.length).toBe(3); // 23 published by alice: 20 + 3.
    expect(second.nextCursor).toBeNull();

    const firstIds = new Set(first.items.map((p) => p.id));
    for (const item of second.items) {
      expect(firstIds.has(item.id)).toBe(false);
    }
  });

  it("returns an empty feed when the user follows nobody", async () => {
    const page = await getFeedPage(eve.id, null);
    expect(page.items).toEqual([]);
    expect(page.nextCursor).toBeNull();
  });

  it("explore lists all published posts newest first and skips drafts", async () => {
    const page = await getExplorePage(null);
    const times = page.items.map((p) => p.publishedAt!.getTime());
    expect(times).toEqual([...times].sort((a, b) => b - a));
    expect(page.items.some((p) => p.slug === "draft-post")).toBe(false);
    // The fixture set is in the first page (real dev data may be newer).
    expect(page.items.some((p) => p.slug === `bulk-22-${suffix}`)).toBe(true);
  });
});

function decodeTestCursor(raw: string) {
  const sep = raw.indexOf("_");
  return {
    publishedAt: Number(raw.slice(0, sep)),
    id: raw.slice(sep + 1),
  };
}
