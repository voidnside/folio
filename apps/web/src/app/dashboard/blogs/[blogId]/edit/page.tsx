import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireSession } from "@/lib/session";
import { apiGet, isNotFound } from "@/lib/api";
import type { OwnerBlogDetail } from "@/lib/api-types";
import { BlogForm } from "@/components/blog-form";
import { deleteBlog } from "@/app/dashboard/actions";

export const metadata: Metadata = {
  title: "Edit blog",
};

export default async function EditBlogPage({
  params,
}: {
  params: Promise<{ blogId: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-xl px-6 py-10">
      <Suspense fallback={<p>Loading blog…</p>}>
        <EditBlogContent params={params} />
      </Suspense>
    </main>
  );
}

async function EditBlogContent({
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
          href={`/dashboard/blogs/${blog.id}`}
          className="text-sm font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
        >
          ← {blog.name}
        </Link>
        <h1 className="text-2xl font-semibold">Edit blog</h1>
      </div>
      <BlogForm
        mode="edit"
        blogId={blog.id}
        initial={{
          name: blog.name,
          description: blog.description ?? "",
          slug: blog.slug,
        }}
      />
      <section className="space-y-2 border-t border-zinc-200 pt-6 dark:border-zinc-800">
        <h2 className="text-lg font-medium text-red-700 dark:text-red-400">
          Danger zone
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Deleting moves the blog and its articles to the trash — everything
          stays restorable from there.
        </p>
        <form action={deleteBlog}>
          <input type="hidden" name="blogId" value={blog.id} />
          <button
            type="submit"
            className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
          >
            Delete blog
          </button>
        </form>
      </section>
    </div>
  );
}
