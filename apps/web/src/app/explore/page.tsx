import type { Metadata } from "next";
import { Suspense } from "react";
import { decodeCursor, getExplorePage } from "@/lib/social";
import { FeedList } from "@/components/feed-list";

export const metadata: Metadata = {
  title: "Explore",
};

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <Suspense fallback={<p>Loading articles…</p>}>
        <ExploreContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ExploreContent({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string }>;
}) {
  const { cursor: rawCursor } = await searchParams;
  const feed = await getExplorePage(decodeCursor(rawCursor));

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Explore</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Recent public articles, newest first.
        </p>
      </div>
      <FeedList
        feed={feed}
        basePath="/explore"
        emptyMessage={
          feed.items.length === 0 && !rawCursor
            ? "No published articles yet."
            : "That's the end of the list."
        }
      />
    </div>
  );
}
