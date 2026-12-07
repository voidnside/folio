import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireSession } from "@/lib/session";
import { getOwnedBlog, getOwnedPost } from "@/lib/blogs";
import { PostEditor } from "@/components/post-editor";

export const metadata: Metadata = {
  title: "Article",
};

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ blogId: string; postId: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <Suspense fallback={<p>Loading article…</p>}>
        <EditPostContent params={params} />
      </Suspense>
    </main>
  );
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

async function EditPostContent({
  params,
}: {
  params: Promise<{ blogId: string; postId: string }>;
}) {
  const { blogId, postId } = await params;
  const session = await requireSession();
  const post = await getOwnedPost(postId, blogId, session.user.id);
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
        <h1 className="text-2xl font-semibold">
          {post.status === "DRAFT" ? "Edit article" : "Published article"}
        </h1>
      </div>

      {post.status === "DRAFT" ? (
        <PostEditor
          mode="edit"
          blogId={blog.id}
          postId={post.id}
          initial={{
            title: post.title,
            slug: post.slug,
            excerpt: post.excerpt ?? "",
            body: post.body,
          }}
        />
      ) : (
        <PublishedPostView
          title={post.title}
          slug={post.slug}
          excerpt={post.excerpt}
          body={post.body}
          publishedAt={post.publishedAt}
        />
      )}
    </div>
  );
}

function PublishedPostView({
  title,
  slug,
  excerpt,
  body,
  publishedAt,
}: {
  title: string;
  slug: string;
  excerpt: string | null;
  body: string;
  publishedAt: Date | null;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-md border border-zinc-200 px-4 py-3 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
        Published{publishedAt ? ` ${formatDate(publishedAt)}` : ""} at
        /b/…/{slug}. Editing published articles isn&apos;t available yet — it
        is an open decision in the product brief.
      </div>
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">{title}</h2>
        {excerpt && (
          <p className="text-sm italic text-zinc-600 dark:text-zinc-400">
            {excerpt}
          </p>
        )}
        <pre className="whitespace-pre-wrap rounded-md border border-zinc-200 bg-zinc-50 px-4 py-3 font-mono text-sm dark:border-zinc-800 dark:bg-zinc-900">
          {body}
        </pre>
      </div>
    </div>
  );
}
