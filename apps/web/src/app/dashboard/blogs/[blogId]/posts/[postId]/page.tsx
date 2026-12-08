import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireSession } from "@/lib/session";
import { apiGet, isNotFound } from "@/lib/api";
import type { OwnerArticle } from "@/lib/api-types";
import { formatDate } from "@/lib/format";
import { PostEditor } from "@/components/post-editor";
import { deleteArticle } from "@/app/dashboard/actions";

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

async function EditPostContent({
  params,
}: {
  params: Promise<{ blogId: string; postId: string }>;
}) {
  const { blogId, postId } = await params;
  await requireSession();

  let article: OwnerArticle;
  try {
    article = await apiGet<OwnerArticle>(`/api/v1/me/articles/${postId}`);
  } catch (err) {
    if (isNotFound(err)) notFound();
    throw err;
  }
  // The article must belong to the blog in the URL, like the previous
  // blogId-scoped lookup did.
  if (article.blogId !== blogId) notFound();

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link
          href={`/dashboard/blogs/${article.blog.id}`}
          className="text-sm font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
        >
          ← {article.blog.name}
        </Link>
        <h1 className="text-2xl font-semibold">
          {article.status === "DRAFT" ? "Edit article" : "Published article"}
        </h1>
      </div>

      {article.status === "DRAFT" ? (
        <PostEditor
          mode="edit"
          blogId={article.blog.id}
          postId={article.id}
          initial={{
            title: article.title,
            slug: article.slug,
            excerpt: article.excerpt ?? "",
            body: article.body,
          }}
        />
      ) : (
        <PublishedPostView
          title={article.title}
          slug={article.slug}
          excerpt={article.excerpt}
          body={article.body}
          publishedAt={article.publishedAt}
        />
      )}

      <section className="space-y-2 border-t border-zinc-200 pt-6 dark:border-zinc-800">
        <h2 className="text-lg font-medium text-red-700 dark:text-red-400">
          Danger zone
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Deleting moves the article to the trash — it stays restorable from
          there until you permanently delete it.
        </p>
        <form action={deleteArticle}>
          <input type="hidden" name="articleId" value={article.id} />
          <input type="hidden" name="blogId" value={article.blogId} />
          <button
            type="submit"
            className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
          >
            Delete article
          </button>
        </form>
      </section>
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
  publishedAt: string | null;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-md border border-zinc-200 px-4 py-3 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
        {publishedAt && `Published ${formatDate(publishedAt)} at `}
        /b/…/{slug}. Editing published articles isn&apos;t available yet —
        it is an open decision in the product brief.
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
