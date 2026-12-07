import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { apiGet, isNotFound } from "@/lib/api";
import type { ArticleDetail, Relationships } from "@/lib/api-types";
import { getSession } from "@/lib/session";
import { formatDate } from "@/lib/format";
import { Markdown } from "@/components/markdown";
import { LikeButton } from "@/components/like-button";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ blogSlug: string; postSlug: string }>;
}): Promise<Metadata> {
  const { blogSlug, postSlug } = await params;
  try {
    const post = await apiGet<ArticleDetail>(
      `/api/v1/blogs/${encodeURIComponent(blogSlug)}/articles/${encodeURIComponent(postSlug)}`,
    );
    return {
      title: post.title,
      description: post.excerpt ?? undefined,
      openGraph: {
        title: post.title,
        description: post.excerpt ?? undefined,
        type: "article",
        publishedTime: post.publishedAt ?? undefined,
      },
    };
  } catch (err) {
    if (isNotFound(err)) return { title: "Article" };
    throw err;
  }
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

  let post: ArticleDetail;
  try {
    // The API returns404 for drafts and unknown slugs alike: drafts must
    // not be distinguishable from nonexistent articles on public routes.
    post = await apiGet<ArticleDetail>(
      `/api/v1/blogs/${encodeURIComponent(blogSlug)}/articles/${encodeURIComponent(postSlug)}`,
    );
  } catch (err) {
    if (isNotFound(err)) notFound();
    throw err;
  }

  const path = `/b/${post.blog.slug}/${post.slug}`;
  const session = await getSession();

  let liked = false;
  if (session) {
    const relationships = await apiGet<Relationships>(
      `/api/v1/me/relationships?postIds=${post.id}`,
    );
    liked = relationships.likedArticleIds.includes(post.id);
  }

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
        likeCount={post.likeCount}
        liked={liked}
        signedIn={session !== null}
      />
      <Markdown>{post.bodyMarkdown}</Markdown>
    </article>
  );
}
