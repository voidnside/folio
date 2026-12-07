import Link from "next/link";
import type { FeedPage } from "@/lib/api-types";
import { formatDate } from "@/lib/format";

export function FeedList({
  feed,
  basePath,
  cursorParam,
  emptyMessage,
}: {
  feed: FeedPage;
  basePath: string;
  cursorParam?: string;
  emptyMessage: string;
}) {
  if (feed.items.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-zinc-300 px-4 py-10 text-center text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ul className="space-y-6">
        {feed.items.map((post) => (
          <li key={post.id} className="space-y-1">
            <Link
              href={`/b/${post.blog.slug}/${post.slug}`}
              className="text-lg font-medium text-zinc-950 underline dark:text-zinc-50"
            >
              {post.title}
            </Link>
            <p className="text-sm text-zinc-500">
              by{" "}
              <Link
                href={`/@${post.author.handle}`}
                className="font-medium text-zinc-700 underline dark:text-zinc-300"
              >
                {post.author.name}
              </Link>{" "}
              in{" "}
              <Link
                href={`/b/${post.blog.slug}`}
                className="font-medium text-zinc-700 underline dark:text-zinc-300"
              >
                {post.blog.name}
              </Link>
              {post.publishedAt && ` · ${formatDate(post.publishedAt)}`}
            </p>
            {post.excerpt && (
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {post.excerpt}
              </p>
            )}
          </li>
        ))}
      </ul>
      {feed.nextCursor && (
        <div className="pt-2">
          <Link
            href={`${basePath}?${cursorParam ?? "cursor"}=${encodeURIComponent(feed.nextCursor)}`}
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            Load older articles
          </Link>
        </div>
      )}
    </div>
  );
}
