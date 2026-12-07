import "server-only";

import { prisma } from "./prisma";

export const FEED_PAGE_SIZE = 20;

// Cursor for newest-first keyset pagination: `publishedAt_ms_id`, matching
// the (publishedAt, id) ordering (docs/research/feed-pagination.md).
export type FeedCursor = { publishedAt: number; id: string };

export function encodeCursor(cursor: FeedCursor): string {
  return `${cursor.publishedAt}_${cursor.id}`;
}

export function decodeCursor(raw: string | undefined): FeedCursor | null {
  if (!raw) return null;
  const sep = raw.indexOf("_");
  if (sep <= 0) return null;
  const publishedAt = Number(raw.slice(0, sep));
  const id = raw.slice(sep + 1);
  if (!Number.isFinite(publishedAt) || !id) return null;
  return { publishedAt, id };
}

export type FeedItem = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  publishedAt: Date | null;
  author: { name: string; handle: string };
  blog: { name: string; slug: string };
};

export type FeedPage = {
  items: FeedItem[];
  nextCursor: string | null;
};

const feedItemSelect = {
  id: true,
  title: true,
  slug: true,
  excerpt: true,
  publishedAt: true,
  author: { select: { name: true, handle: true } },
  blog: { select: { name: true, slug: true } },
} as const;

function toPage(rows: FeedItem[]): FeedPage {
  const hasMore = rows.length > FEED_PAGE_SIZE;
  const items = hasMore ? rows.slice(0, FEED_PAGE_SIZE) : rows;
  const last = items[items.length - 1];
  const nextCursor =
    hasMore && last?.publishedAt
      ? encodeCursor({ publishedAt: last.publishedAt.getTime(), id: last.id })
      : null;
  return { items, nextCursor };
}

function keysetWhere(cursor: FeedCursor | null) {
  if (!cursor) return {};
  const at = new Date(cursor.publishedAt);
  return {
    OR: [
      { publishedAt: { lt: at } },
      { publishedAt: at, id: { lt: cursor.id } },
    ],
  };
}

// Home feed: published posts by the authors this user follows, newest first.
export async function getFeedPage(
  userId: string,
  cursor: FeedCursor | null,
): Promise<FeedPage> {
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
      authorId: { in: followingIds },
      ...keysetWhere(cursor),
    },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: FEED_PAGE_SIZE + 1,
    select: feedItemSelect,
  });
  return toPage(rows);
}

// Explore: every published post, newest first.
export async function getExplorePage(
  cursor: FeedCursor | null,
): Promise<FeedPage> {
  const rows = await prisma.post.findMany({
    where: {
      status: "PUBLISHED",
      ...keysetWhere(cursor),
    },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: FEED_PAGE_SIZE + 1,
    select: feedItemSelect,
  });
  return toPage(rows);
}

export async function isFollowing(
  followerId: string,
  followingId: string,
): Promise<boolean> {
  const row = await prisma.authorFollow.findUnique({
    where: {
      followerId_followingId: { followerId, followingId },
    },
    select: { id: true },
  });
  return row !== null;
}

export async function getLikeCount(postId: string): Promise<number> {
  return prisma.like.count({ where: { postId } });
}

export async function hasLiked(
  userId: string,
  postId: string,
): Promise<boolean> {
  const row = await prisma.like.findUnique({
    where: { userId_postId: { userId, postId } },
    select: { id: true },
  });
  return row !== null;
}
