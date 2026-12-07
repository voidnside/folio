import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireSession } from "@/lib/session";
import { getOwnedBlog } from "@/lib/blogs";
import { PostEditor } from "@/components/post-editor";

export const metadata: Metadata = {
  title: "New article",
};

export default async function NewPostPage({
  params,
}: {
  params: Promise<{ blogId: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <Suspense fallback={<p>Loading…</p>}>
        <NewPostContent params={params} />
      </Suspense>
    </main>
  );
}

async function NewPostContent({
  params,
}: {
  params: Promise<{ blogId: string }>;
}) {
  const { blogId } = await params;
  const session = await requireSession();
  const blog = await getOwnedBlog(blogId, session.user.id);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link
          href={`/dashboard/blogs/${blog.id}`}
          className="text-sm font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
        >
          ← {blog.name}
        </Link>
        <h1 className="text-2xl font-semibold">New article</h1>
      </div>
      <PostEditor blogId={blog.id} mode="create" />
    </div>
  );
}
