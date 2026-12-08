import { prisma } from "../db";
import { PAGE_SIZE } from "../domain/pagination";

// Notification inbox reads (settled storage approach: one row per event;
// unread LIKE events for the same article are grouped into one inbox item at
// read time, with a bounded actor list; opening/marking marks them read).
//
// Composition is computed in memory over the user's events — correct grouping
// and cursor semantics at demo scale; revisit with SQL aggregation if volume
// ever matters.

const actorSelect = { id: true, name: true, handle: true } as const;
const articleSelect = {
  id: true,
  title: true,
  slug: true,
  blog: { select: { slug: true } },
} as const;

type Actor = { id: string; name: string; handle: string };

type InboxItem = {
  key: string;
  type: "FOLLOW" | "LIKE" | "ARTICLE";
  unread: boolean;
  createdAt: string;
  count: number;
  actors: Actor[];
  article: { id: string; title: string; slug: string; blogSlug: string } | null;
};

function decodeCreatedAtCursor(raw: string | undefined): number | null {
  if (!raw) return null;
  const sep = raw.indexOf("_");
  if (sep <= 0) return null;
  const ts = Number(raw.slice(0, sep));
  return Number.isFinite(ts) ? ts : null;
}

export async function getInbox(userId: string, rawCursor?: string) {
  const [unreadLikes, individual] = await Promise.all([
    prisma.notification.findMany({
      where: { userId, type: "LIKE", readAt: null },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        createdAt: true,
        articleId: true,
        actor: { select: actorSelect },
        article: { select: articleSelect },
      },
    }),
    prisma.notification.findMany({
      where: {
        userId,
        OR: [
          { type: { in: ["FOLLOW", "ARTICLE"] } },
          { type: "LIKE", readAt: { not: null } },
        ],
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        type: true,
        readAt: true,
        createdAt: true,
        actor: { select: actorSelect },
        article: { select: articleSelect },
      },
    }),
  ]);

  // Unread likes collapse per article: total count + the latest actors.
  const groups = new Map<
    string,
    {
      key: string;
      type: "LIKE";
      unread: true;
      createdAt: Date;
      count: number;
      actors: Actor[];
      article: InboxItem["article"];
    }
  >();
  for (const event of unreadLikes) {
    const articleId = event.articleId ?? event.article?.id ?? "unknown";
    const key = `lk:${articleId}`;
    const group = groups.get(key);
    if (!group) {
      groups.set(key, {
        key,
        type: "LIKE",
        unread: true,
        createdAt: event.createdAt,
        count: 1,
        actors: event.actor ? [event.actor] : [],
        article: event.article
          ? {
              id: event.article.id,
              title: event.article.title,
              slug: event.article.slug,
              blogSlug: event.article.blog.slug,
            }
          : null,
      });
      continue;
    }
    group.count += 1;
    if (event.createdAt > group.createdAt) {
      group.createdAt = event.createdAt;
    }
    if (
      event.actor &&
      group.actors.length < 3 &&
      !group.actors.some((actor) => actor.id === event.actor!.id)
    ) {
      group.actors.push(event.actor);
    }
  }

  const singles: InboxItem[] = individual.map((event) => ({
    key: `ev:${event.id}`,
    type: event.type,
    unread: event.readAt === null,
    createdAt: event.createdAt.toISOString(),
    count: 1,
    actors: event.actor ? [event.actor] : [],
    article: event.article
      ? {
          id: event.article.id,
          title: event.article.title,
          slug: event.article.slug,
          blogSlug: event.article.blog.slug,
        }
      : null,
  }));

  const merged: Array<InboxItem & { ts: number }> = [
    ...[...groups.values()].map((group) => ({
      ...group,
      createdAt: group.createdAt.toISOString(),
      ts: group.createdAt.getTime(),
    })),
    ...singles.map((item) => ({
      ...item,
      ts: Date.parse(item.createdAt),
    })),
  ].sort((a, b) => b.ts - a.ts);

  const cursorTs = decodeCreatedAtCursor(rawCursor);
  const afterCursor = cursorTs
    ? merged.filter((item) => item.ts < cursorTs)
    : merged;
  const hasMore = afterCursor.length > PAGE_SIZE;
  const items = hasMore ? afterCursor.slice(0, PAGE_SIZE) : afterCursor;
  const last = items[items.length - 1];
  const nextCursor =
    hasMore && last ? `${last.ts}_${last.key}` : null;

  return { items, nextCursor };
}

// Keys are either `ev:{eventId}` (one event) or `lk:{articleId}` (the unread
// like group for an article). Unknown keys are ignored, so retries are safe.
export async function markRead(userId: string, keys: string[]) {
  const now = new Date();
  for (const key of keys) {
    if (key.startsWith("ev:")) {
      await prisma.notification.updateMany({
        where: { id: key.slice(3), userId, readAt: null },
        data: { readAt: now },
      });
    } else if (key.startsWith("lk:")) {
      await prisma.notification.updateMany({
        where: { userId, articleId: key.slice(3), type: "LIKE", readAt: null },
        data: { readAt: now },
      });
    }
  }
  return { ok: true };
}

export async function markAllRead(userId: string) {
  await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
  return { ok: true };
}
