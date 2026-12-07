import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { apiGet, isNotFound } from "@/lib/api";
import {
  withCursor,
  type BlogArticlesPage,
  type BlogDetail,
} from "@/lib/api-types";
import { formatDate } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ blogSlug: string }>;
}): Promise<Metadata> {
  const { blogSlug } = await params;
  try {
    const blog = await apiGet<BlogDetail>(
      `/api/v1/blogs/${encodeURIComponent(blogSlug)}`,
    );
    return {
      title: blog.name,
      description: blog.description ?? undefined,
      openGraph: {
        title: blog.name,
        description: blog.description ?? undefined,
        type: "website",
      },
    };
  } catch (err) {
    if (isNotFound(err)) return { title: "Blog" };
    throw err;
  }
}

export default async function PublicBlogPage({
  params,
  searchParams,
}: {
  params: Promise<{ blogSlug: string }>;
  searchParams: Promise<{ cursor?: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <Suspense fallback={<p>Loading blog…</p>}>
        <PublicBlogContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function PublicBlogContent({
  params,
  searchParams,
}: {
  params: Promise<{ blogSlug: string }>;
  searchParams: Promise<{ cursor?: string }>;
}) {
  const { blogSlug } = await params;
  const { cursor } = await searchParams;

  let blog: BlogDetail;
  try {
    blog = await apiGet<BlogDetail>(
      `/api/v1/blogs/${encodeURIComponent(blogSlug)}`,
    );
  } catch (err) {
    if (isNotFound(err)) notFound();
    throw err;
  }

  const articles = await apiGet<BlogArticlesPage>(
    withCursor(`/api/v1/blogs/${encodeURIComponent(blogSlug)}/articles`, cursor),
  );

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">{blog.name}</h1>
        <p className="text-sm text-zinc-500">
          by{" "}
          <Link
            href={`/@${blog.owner.handle}`}
            className="font-medium text-zinc-700 underline dark:text-zinc-300"
          >
            {blog.owner.name}
          </Link>{" "}
          (@{blog.owner.handle})
        </p>
        {blog.description && (
          <p className="text-zinc-600 dark:text-zinc-400">
            {blog.description}
          </p>
        )}
      </header>

      <section className="space-y-4">
        <h2 className="text-lg font-medium">Articles</h2>
        {articles.items.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No published articles yet.
          </p>
        ) : (
          <>
            <ul className="space-y-5">
              {articles.items.map((post) => (
                <li key={post.slug}>
                  <Link
                    href={`/b/${blog.slug}/${post.slug}`}
                    className="text-lg font-medium text-zinc-950 underline dark:text-zinc-50"
                  >
                    {post.title}
                  </Link>
                  {post.publishedAt && (
                    <p className="text-sm text-zinc-500">
                      {formatDate(post.publishedAt)}
                    </p>
                  )}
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
                  href={`/b/${blog.slug}?cursor=${encodeURIComponent(articles.nextCursor)}`}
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
