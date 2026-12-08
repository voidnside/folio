import { prisma } from "../db";
import { buildPage, decodeCursor, keysetWhere } from "../domain/pagination";

// Home feed: published articles by the authors this user follows, newest
// first. Empty follow set short-circuits to an empty page.

export async function getFeedPage(userId: string, rawCursor?: string) {
  const follows = await prisma.authorFollow.findMany({
    where: { followerId: userId },
    select: { followingId: true },
  });
  const followingIds = follows.map((f) => f.followingId);
  if (followingIds.length === 0) {
    return { items: [], nextCursor: null };
  }

  const rows = await prisma.post.findMany({
    where: {
      status: "PUBLISHED",
      deletedAt: null,
      authorId: { in: followingIds },
      ...keysetWhere(decodeCursor(rawCursor)),
    },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: 21,
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      publishedAt: true,
      updatedAt: true,
      author: { select: { id: true, name: true, handle: true } },
      blog: { select: { name: true, slug: true } },
      _count: { select: { likes: true } },
    },
  });

  const page = buildPage(rows);
  return {
    items: page.items.map((row) => ({
      id: row.id,
      title: row.title,
      slug: row.slug,
      excerpt: row.excerpt,
      publishedAt: row.publishedAt?.toISOString() ?? null,
      updatedAt: row.updatedAt.toISOString(),
      author: row.author,
      blog: row.blog,
      likeCount: row._count.likes,
    })),
    nextCursor: page.nextCursor,
  };
}
