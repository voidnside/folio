import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireSession } from "@/lib/session";
import { apiGet, isNotFound } from "@/lib/api";
import type { OwnerBlogDetail } from "@/lib/api-types";
import { BlogForm } from "@/components/blog-form";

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
    </div>
  );
}
