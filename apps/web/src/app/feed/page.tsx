import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireSession } from "@/lib/session";
import { apiGet } from "@/lib/api";
import { withCursor, type FeedPage } from "@/lib/api-types";
import { FeedList } from "@/components/feed-list";

export const metadata: Metadata = {
  title: "Your feed",
};

export default async function FeedPage({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <Suspense fallback={<p>Loading your feed…</p>}>
        <FeedContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function FeedContent({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string }>;
}) {
  // Auth gate in-page as well as in the proxy (defense in depth).
  await requireSession();
  const { cursor: rawCursor } = await searchParams;
  const feed = await apiGet<FeedPage>(
    withCursor("/api/v1/feed", rawCursor),
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Your feed</h1>
      <FeedList
        feed={feed}
        basePath="/feed"
        emptyMessage={
          feed.items.length === 0 && !rawCursor
            ? "Your feed is empty. Follow authors to see their writing here — try Explore to find them."
            : "Nothing older in your feed."
        }
      />
      {feed.items.length === 0 && !rawCursor && (
        <Link
          href="/explore"
          className="inline-block font-medium text-zinc-950 underline dark:text-zinc-50"
        >
          Browse Explore
        </Link>
      )}
    </div>
  );
}
