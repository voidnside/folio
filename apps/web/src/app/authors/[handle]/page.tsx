import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { apiGet, isNotFound } from "@/lib/api";
import {
  withCursor,
  type AuthorArticlesPage,
  type AuthorProfile,
  type HandleResponse,
  type Relationships,
} from "@/lib/api-types";
import { getSession } from "@/lib/session";
import { formatDate } from "@/lib/format";
import { FollowButton } from "@/components/follow-button";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  try {
    const author = await apiGet<AuthorProfile>(
      `/api/v1/authors/${encodeURIComponent(handle)}`,
    );
    return {
      title: `${author.name} (@${author.handle})`,
      description: `Published articles and blogs by ${author.name}.`,
      openGraph: {
        title: `${author.name} (@${author.handle})`,
        description: `Published articles and blogs by ${author.name}.`,
        type: "profile",
      },
    };
  } catch (err) {
    if (isNotFound(err)) return { title: "Author" };
    throw err;
  }
}

// Public author profile. The browser URL is /@handle (see the rewrite in
// next.config.ts); this segment only exists because "@..." folders are
// parallel-route slots in the App Router.
export default async function AuthorPage({
  params,
  searchParams,
}: {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ cursor?: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <Suspense fallback={<p>Loading author…</p>}>
        <AuthorContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function AuthorContent({
  params,
  searchParams,
}: {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ cursor?: string }>;
}) {
  const { handle } = await params;
  const { cursor } = await searchParams;

  let profile: AuthorProfile;
  try {
    profile = await apiGet<AuthorProfile>(
      `/api/v1/authors/${encodeURIComponent(handle)}`,
    );
  } catch (err) {
    if (isNotFound(err)) {
      // Old profile URLs keep working: resolve retired handles to the
      // account's current handle (aliases are reserved for its lifetime).
      const resolved = await apiGet<HandleResponse>(
        `/api/v1/handles/${encodeURIComponent(handle)}`,
      ).catch(() => null);
      if (resolved) {
        permanentRedirect(`/@${resolved.handle}`);
      }
      notFound();
    }
    throw err;
  }

  const [articles, session] = await Promise.all([
    apiGet<AuthorArticlesPage>(
      withCursor(
        `/api/v1/authors/${encodeURIComponent(handle)}/articles`,
        cursor,
      ),
    ),
    getSession(),
  ]);

  let following = false;
  if (session) {
    const relationships = await apiGet<Relationships>(
      `/api/v1/me/relationships?authorIds=${profile.id}`,
    );
    following = relationships.followingAuthorIds.includes(profile.id);
  }

  return (
    <div className="space-y-10">
      <header className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">
            {profile.name}
          </h1>
          <p className="text-zinc-500">
            @{profile.handle} ·{" "}
            {profile.followerCount}{" "}
            {profile.followerCount === 1 ? "follower" : "followers"}
          </p>
        </div>
        <FollowButton
          targetUserId={profile.id}
          targetHandle={profile.handle}
          signedIn={session !== null}
          following={following}
          isSelf={session?.user.id === profile.id}
        />
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Blogs</h2>
        {profile.blogs.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No blogs yet.
          </p>
        ) : (
          <ul className="divide-y divide-zinc-200 rounded-md border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {profile.blogs.map((blog) => (
              <li key={blog.slug} className="px-4 py-3">
                <Link
                  href={`/b/${blog.slug}`}
                  className="font-medium text-zinc-950 underline dark:text-zinc-50"
                >
                  {blog.name}
                </Link>
                <p className="text-sm text-zinc-500">
                  {blog.publishedArticleCount}{" "}
                  {blog.publishedArticleCount === 1 ? "article" : "articles"}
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
        {articles.items.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No published articles yet.
          </p>
        ) : (
          <>
            <ul className="space-y-4">
              {articles.items.map((post) => (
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
            {articles.nextCursor && (
              <div className="pt-2">
                <Link
                  href={`/@${profile.handle}?cursor=${encodeURIComponent(articles.nextCursor)}`}
                  className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                >
                  Load older articles
                </Link>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
