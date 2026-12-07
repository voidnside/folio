import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPublicBlog } from "@/lib/public";
import { formatDate } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ blogSlug: string }>;
}): Promise<Metadata> {
  const { blogSlug } = await params;
  const blog = await getPublicBlog(blogSlug);
  if (!blog) {
    return { title: "Blog" };
  }
  return {
    title: blog.name,
    description: blog.description ?? undefined,
    openGraph: {
      title: blog.name,
      description: blog.description ?? undefined,
      type: "website",
    },
  };
}

export default async function PublicBlogPage({
  params,
}: {
  params: Promise<{ blogSlug: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <Suspense fallback={<p>Loading blog…</p>}>
        <PublicBlogContent params={params} />
      </Suspense>
    </main>
  );
}

async function PublicBlogContent({
  params,
}: {
  params: Promise<{ blogSlug: string }>;
}) {
  const { blogSlug } = await params;
  const blog = await getPublicBlog(blogSlug);
  if (!blog) {
    notFound();
  }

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
        {blog.posts.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No published articles yet.
          </p>
        ) : (
          <ul className="space-y-5">
            {blog.posts.map((post) => (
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
        )}
      </section>
    </div>
  );
}
