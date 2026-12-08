import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireSession } from "@/lib/session";
import { apiGet } from "@/lib/api";
import { withCursor, type InboxPage } from "@/lib/api-types";
import {
  markAllNotificationsRead,
  openNotification,
} from "./actions";

export const metadata: Metadata = {
  title: "Notifications",
};

type InboxItem = InboxPage["items"][number];

function describe(item: InboxItem): string {
  const names = item.actors.map((actor) => actor.name).join(", ");
  switch (item.type) {
    case "FOLLOW":
      return `${names || "Someone"} started following you`;
    case "ARTICLE":
      return item.article
        ? `${names || "Someone"} published “${item.article.title}”`
        : `${names || "Someone"} published a new article`;
    case "LIKE":
      if (!item.article) return `${names || "Someone"} liked your article`;
      return item.count > 1
        ? `${names || "Someone"} and others liked “${item.article.title}” (${item.count} likes)`
        : `${names || "Someone"} liked “${item.article.title}”`;
    default:
      return "New activity";
  }
}

function targetFor(item: InboxItem): string {
  if (item.article) return `/b/${item.article.blogSlug}/${item.article.slug}`;
  const actor = item.actors[0];
  return actor ? `/@${actor.handle}` : "/dashboard/notifications";
}

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <Suspense fallback={<p>Loading notifications…</p>}>
        <NotificationsContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function NotificationsContent({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string }>;
}) {
  await requireSession();
  const { cursor } = await searchParams;
  const inbox = await apiGet<InboxPage>(
    withCursor("/api/v1/me/notifications", cursor),
  );
  const hasUnread = inbox.items.some((item) => item.unread);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Notifications</h1>
        {hasUnread && (
          <form action={markAllNotificationsRead}>
            <button
              type="submit"
              className="text-sm font-medium text-zinc-600 underline hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
            >
              Mark all read
            </button>
          </form>
        )}
      </div>

      {inbox.items.length === 0 ? (
        <div className="rounded-md border border-dashed border-zinc-300 px-4 py-10 text-center text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          No notifications yet. When people follow you, like your articles, or
          you publish to followers, activity shows up here.
        </div>
      ) : (
        <>
          <ul className="space-y-2">
            {inbox.items.map((item) => (
              <li
                key={item.key}
                className={
                  item.unread
                    ? "rounded-md border border-zinc-300 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900"
                    : "rounded-md border border-zinc-200 dark:border-zinc-800"
                }
              >
                <form action={openNotification}>
                  <input type="hidden" name="key" value={item.key} />
                  <input
                    type="hidden"
                    name="target"
                    value={targetFor(item)}
                  />
                  <button
                    type="submit"
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm"
                  >
                    <span
                      className={
                        item.unread
                          ? "font-medium text-zinc-950 dark:text-zinc-50"
                          : "text-zinc-600 dark:text-zinc-400"
                      }
                    >
                      {describe(item)}
                    </span>
                    <span className="shrink-0 text-xs text-zinc-500">
                      {new Date(item.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </button>
                </form>
              </li>
            ))}
          </ul>
          {inbox.nextCursor && (
            <div className="pt-2">
              <Link
                href={`/dashboard/notifications?cursor=${encodeURIComponent(inbox.nextCursor)}`}
                className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
              >
                Load older notifications
              </Link>
            </div>
          )}
        </>
      )}

      <Link
        href="/dashboard"
        className="inline-block text-sm font-medium text-zinc-600 underline hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
      >
        ← Dashboard
      </Link>
    </div>
  );
}
