import { prisma } from "../db";
import {
  buildPage,
  decodeCursor,
  keysetWhere,
  PAGE_SIZE,
} from "../domain/pagination";

// Public reads: drafts and unpublished content never leave this module.
// Queries are ported from the web app's read layer; the web switches over
// slice by slice in Phase 5.

const cardSelect = {
  id: true,
  title: true,
  slug: true,
  excerpt: true,
  publishedAt: true,
  updatedAt: true,
  author: { select: { id: true, name: true, handle: true } },
  blog: { select: { name: true, slug: true } },
  _count: { select: { likes: true } },
} as const;

type CardRow = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  publishedAt: Date | null;
  updatedAt: Date;
  author: { id: string; name: string; handle: string };
  blog: { name: string; slug: string };
  _count: { likes: number };
};

function toCard(row: CardRow) {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    updatedAt: row.updatedAt.toISOString(),
    author: row.author,
    blog: row.blog,
    likeCount: row._count.likes,
  };
}

export async function getAuthorProfile(handle: string) {
  return prisma.user.findUnique({
    where: { handle },
    select: {
      id: true,
      name: true,
      handle: true,
      _count: { select: { followers: true } },
      blogs: {
        where: { deletedAt: null },
        orderBy: { createdAt: "asc" },
        select: {
          name: true,
          slug: true,
          description: true,
          _count: { select: { posts: { where: { status: "PUBLISHED" } } } },
        },
      },
    },
  });
}

export async function getAuthorArticles(handle: string, rawCursor?: string) {
  const author = await prisma.user.findUnique({
    where: { handle },
    select: { id: true },
  });
  if (!author) return null;

  const rows = await prisma.post.findMany({
    where: {
      authorId: author.id,
      status: "PUBLISHED",
      deletedAt: null,
      ...keysetWhere(decodeCursor(rawCursor)),
    },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: PAGE_SIZE + 1,
    select: cardSelect,
  });
  const page = buildPage(rows);
  return { items: page.items.map(toCard), nextCursor: page.nextCursor };
}

export async function getBlog(slug: string) {
  return prisma.blog.findUnique({
    where: { slug, deletedAt: null },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      owner: { select: { id: true, name: true, handle: true } },
    },
  });
}

export async function getBlogArticles(blogSlug: string, rawCursor?: string) {
  const blog = await prisma.blog.findUnique({
    where: { slug: blogSlug, deletedAt: null },
    select: { id: true },
  });
  if (!blog) return null;

  const rows = await prisma.post.findMany({
    where: {
      blogId: blog.id,
      status: "PUBLISHED",
      deletedAt: null,
      ...keysetWhere(decodeCursor(rawCursor)),
    },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: PAGE_SIZE + 1,
    select: cardSelect,
  });
  const page = buildPage(rows);
  return { items: page.items.map(toCard), nextCursor: page.nextCursor };
}

export async function getArticle(blogSlug: string, postSlug: string) {
  const row = await prisma.post.findFirst({
    where: {
      slug: postSlug,
      status: "PUBLISHED",
      deletedAt: null,
      blog: { slug: blogSlug, deletedAt: null },
    },
    select: { ...cardSelect, body: true },
  });
  if (!row) return null;
  return {
    ...toCard(row),
    bodyMarkdown: row.body,
  };
}

export async function getExplore(rawCursor?: string) {
  const rows = await prisma.post.findMany({
    where: {
      status: "PUBLISHED",
      deletedAt: null,
      ...keysetWhere(decodeCursor(rawCursor)),
    },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: PAGE_SIZE + 1,
    select: cardSelect,
  });
  const page = buildPage(rows);
  return { items: page.items.map(toCard), nextCursor: page.nextCursor };
}

// Old-handle resolution: /@old-handle pages call this before giving up, so
// a changed handle keeps its old links working (aliases are reserved for the
// life of the account).
export async function resolveHandle(fromHandle: string) {
  const alias = await prisma.handleAlias.findUnique({
    where: { fromHandle },
    select: { userId: true },
  });
  if (!alias) return null;
  const user = await prisma.user.findUnique({
    where: { id: alias.userId },
    select: { handle: true },
  });
  if (!user) return null; // account deleted: aliases were released
  return { handle: user.handle };
}
