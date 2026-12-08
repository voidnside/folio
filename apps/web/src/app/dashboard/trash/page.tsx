import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireSession } from "@/lib/session";
import { apiGet } from "@/lib/api";
import type { Trash } from "@/lib/api-types";
import { formatDate } from "@/lib/format";
import { PurgeForm } from "@/components/purge-form";
import { purgeArticle, purgeBlog, restoreArticle, restoreBlog } from "./actions";

export const metadata: Metadata = {
  title: "Trash",
};

export default async function TrashPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <Suspense fallback={<p>Loading trash…</p>}>
        <TrashContent />
      </Suspense>
    </main>
  );
}

async function TrashContent() {
  await requireSession();
  const trash = await apiGet<Trash>("/api/v1/me/trash");
  const empty = trash.blogs.length === 0 && trash.articles.length === 0;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link
          href="/dashboard"
          className="text-sm font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
        >
          ← Dashboard
        </Link>
        <h1 className="text-2xl font-semibold">Trash</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Restorable until you permanently delete it. Permanent deletion needs
          your password and can&apos;t be undone — old URLs stay reserved.
        </p>
      </div>

      {empty ? (
        <div className="rounded-md border border-dashed border-zinc-300 px-4 py-10 text-center text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          Nothing in the trash.
        </div>
      ) : (
        <>
          {trash.blogs.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-medium">Blogs</h2>
              <ul className="space-y-4">
                {trash.blogs.map((blog) => (
                  <li
                    key={blog.id}
                    className="rounded-md border border-zinc-200 px-4 py-3 dark:border-zinc-800"
                  >
                    <p className="font-medium">{blog.name}</p>
                    <p className="text-sm text-zinc-500">
                      /b/{blog.slug}
                      {blog.deletedAt &&
                        ` · deleted ${formatDate(blog.deletedAt)}`}
                    </p>
                    <div className="mt-2 flex flex-wrap items-end gap-4">
                      <form action={restoreBlog}>
                        <input type="hidden" name="blogId" value={blog.id} />
                        <button
                          type="submit"
                          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                        >
                          Restore
                        </button>
                      </form>
                      <PurgeForm
                        action={purgeBlog}
                        idField="blogId"
                        idValue={blog.id}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {trash.articles.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-medium">Articles</h2>
              <ul className="space-y-4">
                {trash.articles.map((article) => (
                  <li
                    key={article.id}
                    className="rounded-md border border-zinc-200 px-4 py-3 dark:border-zinc-800"
                  >
                    <p className="font-medium">{article.title}</p>
                    <p className="text-sm text-zinc-500">
                      in {article.blogName}
                      {article.deletedAt &&
                        ` · deleted ${formatDate(article.deletedAt)}`}
                    </p>
                    <div className="mt-2 flex flex-wrap items-end gap-4">
                      <form action={restoreArticle}>
                        <input
                          type="hidden"
                          name="articleId"
                          value={article.id}
                        />
                        <button
                          type="submit"
                          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                        >
                          Restore
                        </button>
                      </form>
                      <PurgeForm
                        action={purgeArticle}
                        idField="articleId"
                        idValue={article.id}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
