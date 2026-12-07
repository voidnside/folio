import { prisma } from "../db";
import { ApiError } from "../errors";
import { validateHandle } from "../domain/handle";
import { validateSlug } from "../domain/slug";

// Owner operations. Messages match the web app's current UX so the UI keeps
// its wording after the Phase 5 cutover.
//
// Settled product rules enforced here:
// - Slugs are set once at creation and never change.
// - Published-article edits take effect immediately (2026-12-07 decision);
//   revision snapshots are added with the schema changes in Phase 6.
// - Publishing with an empty excerpt falls back to the first ~200 characters
//   of the body; republishing after unpublish sets a new publication date.

function required(value: string | undefined | null, label: string): string {
  const text = String(value ?? "").trim();
  if (!text) {
    throw ApiError.badRequest(`${label} is required.`);
  }
  return text;
}

function isP2002(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    (err as { code?: string }).code === "P2002"
  );
}

const ownerArticleSelect = {
  id: true,
  title: true,
  slug: true,
  status: true,
  publishedAt: true,
  updatedAt: true,
} as const;

// --- Blogs ---------------------------------------------------------------

export async function listBlogs(userId: string) {
  const blogs = await prisma.blog.findMany({
    where: { ownerId: userId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      _count: { select: { posts: true } },
    },
  });
  return blogs.map((blog) => ({
    id: blog.id,
    name: blog.name,
    slug: blog.slug,
    description: blog.description,
    articleCount: blog._count.posts,
  }));
}

export async function createBlog(
  userId: string,
  input: { name?: string; slug?: string; description?: string },
) {
  const name = required(input.name, "Name");
  const description = String(input.description ?? "").trim();
  const slugResult = validateSlug(String(input.slug ?? ""), name);
  if (!slugResult.ok) {
    throw ApiError.badRequest(slugResult.error);
  }

  const existing = await prisma.blog.findUnique({
    where: { slug: slugResult.slug },
    select: { id: true },
  });
  if (existing) {
    throw ApiError.badRequest("That blog URL is already in use.");
  }

  const blog = await prisma.blog.create({
    data: {
      name,
      slug: slugResult.slug,
      description: description || null,
      ownerId: userId,
    },
  });
  return { id: blog.id, name: blog.name, slug: blog.slug, description: blog.description };
}

export async function getOwnedBlog(blogId: string, userId: string) {
  const blog = await prisma.blog.findFirst({
    where: { id: blogId, ownerId: userId },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      posts: { orderBy: { updatedAt: "desc" }, select: ownerArticleSelect },
    },
  });
  if (!blog) {
    throw ApiError.notFound("Blog not found.");
  }
  return {
    id: blog.id,
    name: blog.name,
    slug: blog.slug,
    description: blog.description,
    articles: blog.posts.map((post) => ({
      ...post,
      publishedAt: post.publishedAt?.toISOString() ?? null,
      updatedAt: post.updatedAt.toISOString(),
    })),
  };
}

export async function updateBlog(
  blogId: string,
  userId: string,
  input: { name?: string; description?: string },
) {
  const blog = await prisma.blog.findFirst({
    where: { id: blogId, ownerId: userId },
    select: { id: true },
  });
  if (!blog) {
    throw ApiError.notFound("Blog not found.");
  }

  const name = required(input.name, "Name");
  const description = String(input.description ?? "").trim();

  // The slug is intentionally not accepted: blog URLs are set at creation.
  await prisma.blog.update({
    where: { id: blog.id },
    data: { name, description: description || null },
  });
  return { ok: true };
}

// --- Articles ------------------------------------------------------------

export async function createArticle(
  blogId: string,
  userId: string,
  input: { title?: string; slug?: string; excerpt?: string; body?: string },
) {
  const blog = await prisma.blog.findFirst({
    where: { id: blogId, ownerId: userId },
    select: { id: true },
  });
  if (!blog) {
    throw ApiError.notFound("Blog not found.");
  }

  const title = required(input.title, "Title");
  const slugResult = validateSlug(String(input.slug ?? ""), title);
  if (!slugResult.ok) {
    throw ApiError.badRequest(slugResult.error);
  }

  const existing = await prisma.post.findUnique({
    where: { blogId_slug: { blogId: blog.id, slug: slugResult.slug } },
    select: { id: true },
  });
  if (existing) {
    throw ApiError.badRequest(
      "An article with that URL already exists in this blog.",
    );
  }

  const excerpt = String(input.excerpt ?? "").trim();
  const body = String(input.body ?? "");

  const post = await prisma.post.create({
    data: {
      title,
      slug: slugResult.slug,
      excerpt: excerpt || null,
      body,
      blogId: blog.id,
      authorId: userId,
    },
  });
  return { id: post.id, blogId: blog.id, slug: post.slug };
}

export async function getOwnedArticle(articleId: string, userId: string) {
  const post = await prisma.post.findFirst({
    where: { id: articleId, blog: { ownerId: userId } },
    select: {
      id: true,
      blogId: true,
      title: true,
      slug: true,
      excerpt: true,
      body: true,
      status: true,
      publishedAt: true,
      updatedAt: true,
      blog: { select: { id: true, name: true, slug: true } },
    },
  });
  if (!post) {
    throw ApiError.notFound("Article not found.");
  }
  return {
    ...post,
    publishedAt: post.publishedAt?.toISOString() ?? null,
    updatedAt: post.updatedAt.toISOString(),
  };
}

export async function saveArticle(
  articleId: string,
  userId: string,
  input: { title?: string; excerpt?: string; body?: string },
) {
  const post = await prisma.post.findFirst({
    where: { id: articleId, blog: { ownerId: userId } },
    select: { id: true },
  });
  if (!post) {
    throw ApiError.notFound("Article not found.");
  }

  const title = required(input.title, "Title");
  const excerpt = String(input.excerpt ?? "").trim();
  const body = String(input.body ?? "");

  await prisma.post.update({
    where: { id: post.id },
    data: { title, excerpt: excerpt || null, body },
  });
  return { ok: true };
}

export async function publishArticle(
  articleId: string,
  userId: string,
  input: { title?: string; excerpt?: string; body?: string },
) {
  const post = await prisma.post.findFirst({
    where: { id: articleId, blog: { ownerId: userId } },
    select: { id: true, publishedAt: true },
  });
  if (!post) {
    throw ApiError.notFound("Article not found.");
  }

  const title = required(input.title, "Title");
  const body = String(input.body ?? "");
  if (!body.trim()) {
    throw ApiError.badRequest("Add article content before publishing.");
  }

  const excerpt = String(input.excerpt ?? "").trim();
  const excerptFallback = body.trim().slice(0, 200);
  const nextExcerpt = excerpt || excerptFallback;

  await prisma.post.update({
    where: { id: post.id },
    data: {
      title,
      excerpt: nextExcerpt,
      body,
      status: "PUBLISHED",
      publishedAt: post.publishedAt ?? new Date(),
    },
  });
  return { ok: true, status: "PUBLISHED" as const };
}

export async function unpublishArticle(articleId: string, userId: string) {
  const post = await prisma.post.findFirst({
    where: { id: articleId, blog: { ownerId: userId } },
    select: { id: true, status: true },
  });
  if (!post) {
    throw ApiError.notFound("Article not found.");
  }
  if (post.status !== "PUBLISHED") {
    throw ApiError.badRequest("The article is not published.");
  }

  // Returning to draft also clears the publication time so a later republish
  // gets a new date and returns to the top of feeds (settled rule).
  await prisma.post.update({
    where: { id: post.id },
    data: { status: "DRAFT", publishedAt: null },
  });
  return { ok: true, status: "DRAFT" as const };
}

// --- Social ---------------------------------------------------------------

export async function follow(followerId: string, targetId: string) {
  if (followerId === targetId) {
    throw ApiError.badRequest("You cannot follow yourself.");
  }
  const target = await prisma.user.findUnique({
    where: { id: targetId },
    select: { id: true },
  });
  if (!target) {
    throw ApiError.notFound("Author not found.");
  }

  const existing = await prisma.authorFollow.findUnique({
    where: { followerId_followingId: { followerId, followingId: targetId } },
    select: { id: true },
  });
  if (!existing) {
    try {
      await prisma.authorFollow.create({
        data: { followerId, followingId: targetId },
      });
    } catch (err) {
      if (!isP2002(err)) throw err; // concurrent duplicate = already followed
    }
  }
  return { following: true };
}

export async function unfollow(followerId: string, targetId: string) {
  await prisma.authorFollow.deleteMany({
    where: { followerId, followingId: targetId },
  });
  return { following: false };
}

export async function like(userId: string, articleId: string) {
  const post = await prisma.post.findFirst({
    where: { id: articleId, status: "PUBLISHED" },
    select: { id: true },
  });
  if (!post) {
    throw ApiError.notFound("Article not found.");
  }

  const existing = await prisma.like.findUnique({
    where: { userId_postId: { userId, postId: articleId } },
    select: { id: true },
  });
  if (!existing) {
    try {
      await prisma.like.create({ data: { userId, postId: articleId } });
    } catch (err) {
      if (!isP2002(err)) throw err;
    }
  }
  return { liked: true };
}

export async function unlike(userId: string, articleId: string) {
  await prisma.like.deleteMany({ where: { userId, postId: articleId } });
  return { liked: false };
}

export async function getRelationships(
  userId: string,
  authorIds: string[],
  postIds: string[],
) {
  const [following, liked] = await Promise.all([
    authorIds.length
      ? prisma.authorFollow.findMany({
          where: { followerId: userId, followingId: { in: authorIds } },
          select: { followingId: true },
        })
      : [],
    postIds.length
      ? prisma.like.findMany({
          where: { userId, postId: { in: postIds } },
          select: { postId: true },
        })
      : [],
  ]);
  return {
    followingAuthorIds: following.map((f) => f.followingId),
    likedArticleIds: liked.map((l) => l.postId),
  };
}

// --- Account --------------------------------------------------------------

export async function changeHandle(userId: string, handle: string) {
  const validation = validateHandle(handle);
  if (!validation.ok) {
    throw ApiError.badRequest(validation.error);
  }

  const existing = await prisma.user.findUnique({
    where: { handle: validation.handle },
    select: { id: true },
  });
  if (existing && existing.id !== userId) {
    throw ApiError.badRequest("That handle is already taken.");
  }
  if (existing) {
    return { handle: validation.handle };
  }

  try {
    await prisma.user.update({
      where: { id: userId },
      data: { handle: validation.handle },
    });
  } catch (err) {
    if (isP2002(err)) {
      throw ApiError.badRequest("That handle is already taken.");
    }
    throw err;
  }
  return { handle: validation.handle };
}
