import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPublicAuthor } from "@/lib/public";
import { getSession } from "@/lib/session";
import { isFollowing } from "@/lib/social";
import { formatDate } from "@/lib/format";
import { FollowButton } from "@/components/follow-button";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const author = await getPublicAuthor(handle);
  if (!author) {
    return { title: "Author" };
  }
  return {
    title: `${author.name} (@${author.handle})`,
    description: `Published articles and blogs by ${author.name}.`,
    openGraph: {
      title: `${author.name} (@${author.handle})`,
      description: `Published articles and blogs by ${author.name}.`,
      type: "profile",
    },
  };
}

// Public author profile. The browser URL is /@handle (see the rewrite in
// next.config.ts); this segment only exists because "@..." folders are
// parallel-route slots in the App Router.
export default async function AuthorPage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <Suspense fallback={<p>Loading author…</p>}>
        <AuthorContent params={params} />
      </Suspense>
    </main>
  );
}

async function AuthorContent({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const author = await getPublicAuthor(handle);
  if (!author) {
    notFound();
  }

  const session = await getSession();
  const following = session
    ? await isFollowing(session.user.id, author.id)
    : false;

  return (
    <div className="space-y-10">
      <header className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">
            {author.name}
          </h1>
          <p className="text-zinc-500">@{author.handle}</p>
        </div>
        <FollowButton
          targetUserId={author.id}
          targetHandle={author.handle}
          signedIn={session !== null}
          following={following}
          isSelf={session?.user.id === author.id}
        />
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Blogs</h2>
        {author.blogs.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No blogs yet.
          </p>
        ) : (
          <ul className="divide-y divide-zinc-200 rounded-md border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {author.blogs.map((blog) => (
              <li key={blog.slug} className="px-4 py-3">
                <Link
                  href={`/b/${blog.slug}`}
                  className="font-medium text-zinc-950 underline dark:text-zinc-50"
                >
                  {blog.name}
                </Link>
                <p className="text-sm text-zinc-500">
                  {blog._count.posts}{" "}
                  {blog._count.posts === 1 ? "article" : "articles"}
                </p>
                {blog.description && (
                  <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    {blog.description}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Articles</h2>
        {author.posts.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No published articles yet.
          </p>
        ) : (
          <ul className="space-y-4">
            {author.posts.map((post) => (
              <li key={`${post.blog.slug}/${post.slug}`}>
                <Link
                  href={`/b/${post.blog.slug}/${post.slug}`}
                  className="text-lg font-medium text-zinc-950 underline dark:text-zinc-50"
                >
                  {post.title}
                </Link>
                <p className="text-sm text-zinc-500">
                  in {post.blog.name}
                  {post.publishedAt && ` · ${formatDate(post.publishedAt)}`}
                </p>
                {post.excerpt && (
                  <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    {post.excerpt}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
