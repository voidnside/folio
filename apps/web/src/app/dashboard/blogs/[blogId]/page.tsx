import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireSession } from "@/lib/session";
import { apiGet, isNotFound } from "@/lib/api";
import type { OwnerBlogDetail } from "@/lib/api-types";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Blog",
};

export default async function BlogPage({
  params,
}: {
  params: Promise<{ blogId: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <Suspense fallback={<p>Loading blog…</p>}>
        <BlogContent params={params} />
      </Suspense>
    </main>
  );
}

async function BlogContent({
  params,
}: {
  params: Promise<{ blogId: string }>;
}) {
  const { blogId } = await params;
  await requireSession();

  let blog: OwnerBlogDetail;
  try {
    blog = await apiGet<OwnerBlogDetail>(`/api/v1/me/blogs/${blogId}`);
  } catch (err) {
    if (isNotFound(err)) notFound();
    throw err;
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link
          href="/dashboard"
          className="text-sm font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
        >
          ← Dashboard
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">{blog.name}</h1>
            <p className="text-sm text-zinc-500">/b/{blog.slug}</p>
          </div>
          <div className="flex gap-3">
            <Link
              href={`/dashboard/blogs/${blog.id}/edit`}
              className="text-sm font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
            >
              Edit blog
            </Link>
            <Link
              href={`/dashboard/blogs/${blog.id}/posts/new`}
              className="rounded-md bg-zinc-950 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-300"
            >
              New article
            </Link>
          </div>
        </div>
        {blog.description && (
          <p className="text-zinc-600 dark:text-zinc-400">
            {blog.description}
          </p>
        )}
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Articles</h2>
        {blog.articles.length === 0 ? (
          <div className="rounded-md border border-dashed border-zinc-300 px-4 py-10 text-center text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
            No articles yet. Write your first one.
          </div>
        ) : (
          <ul className="divide-y divide-zinc-200 rounded-md border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {blog.articles.map((post) => (
              <li
                key={post.id}
                className="flex items-center justify-between px-4 py-3"
              >
                <div>
                  <Link
                    href={`/dashboard/blogs/${blog.id}/posts/${post.id}`}
                    className="font-medium text-zinc-950 underline dark:text-zinc-50"
                  >
                    {post.title}
                  </Link>
                  <p className="text-sm text-zinc-500">
                    Updated {formatDate(post.updatedAt)}
                    {post.publishedAt &&
                      ` · Published ${formatDate(post.publishedAt)}`}
                  </p>
                </div>
                <span
                  className={
                    post.status === "PUBLISHED"
                      ? "rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800 dark:bg-green-950 dark:text-green-300"
                      : "rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                  }
                >
                  {post.status === "PUBLISHED" ? "Published" : "Draft"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
