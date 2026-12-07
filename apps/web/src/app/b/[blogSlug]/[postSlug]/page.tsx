import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPublicPost } from "@/lib/public";
import { getSession } from "@/lib/session";
import { getLikeCount, hasLiked } from "@/lib/social";
import { formatDate } from "@/lib/format";
import { Markdown } from "@/components/markdown";
import { LikeButton } from "@/components/like-button";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ blogSlug: string; postSlug: string }>;
}): Promise<Metadata> {
  const { blogSlug, postSlug } = await params;
  const post = await getPublicPost(blogSlug, postSlug);
  if (!post) {
    return { title: "Article" };
  }
  return {
    title: post.title,
    description: post.excerpt ?? undefined,
    openGraph: {
      title: post.title,
      description: post.excerpt ?? undefined,
      type: "article",
      publishedTime: post.publishedAt?.toISOString(),
    },
  };
}

export default async function PublicPostPage({
  params,
}: {
  params: Promise<{ blogSlug: string; postSlug: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <Suspense fallback={<p>Loading article…</p>}>
        <PublicPostContent params={params} />
      </Suspense>
    </main>
  );
}

async function PublicPostContent({
  params,
}: {
  params: Promise<{ blogSlug: string; postSlug: string }>;
}) {
  const { blogSlug, postSlug } = await params;
  // Returns null for drafts and unknown slugs alike: drafts must not be
  // distinguishable from nonexistent articles on public routes.
  const post = await getPublicPost(blogSlug, postSlug);
  if (!post) {
    notFound();
  }

  const path = `/b/${post.blog.slug}/${post.slug}`;
  const session = await getSession();
  const [likeCount, liked] = await Promise.all([
    getLikeCount(post.id),
    session ? hasLiked(session.user.id, post.id) : Promise.resolve(false),
  ]);

  return (
    <article className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold leading-tight tracking-tight">
          {post.title}
        </h1>
        <p className="text-sm text-zinc-500">
          in{" "}
          <Link
            href={`/b/${post.blog.slug}`}
            className="font-medium text-zinc-700 underline dark:text-zinc-300"
          >
            {post.blog.name}
          </Link>
          {" by "}
          <Link
            href={`/@${post.author.handle}`}
            className="font-medium text-zinc-700 underline dark:text-zinc-300"
          >
            {post.author.name}
          </Link>
          {post.publishedAt && ` · ${formatDate(post.publishedAt)}`}
        </p>
        {post.excerpt && (
          <p className="text-sm italic text-zinc-600 dark:text-zinc-400">
            {post.excerpt}
          </p>
        )}
      </header>
      <LikeButton
        postId={post.id}
        path={path}
        likeCount={likeCount}
        liked={liked}
        signedIn={session !== null}
      />
      <Markdown>{post.body}</Markdown>
    </article>
  );
}
