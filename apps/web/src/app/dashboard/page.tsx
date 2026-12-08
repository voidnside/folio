import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireSession } from "@/lib/session";
import { apiGet } from "@/lib/api";
import type { OwnedBlogsPage } from "@/lib/api-types";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <Suspense fallback={<p>Loading your dashboard…</p>}>
        <DashboardContent />
      </Suspense>
    </main>
  );
}

async function DashboardContent() {
  const session = await requireSession();
  const blogs = await apiGet<OwnedBlogsPage>("/api/v1/me/blogs");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <Link
          href="/dashboard/blogs/new"
          className="rounded-md bg-zinc-950 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-300"
        >
          New blog
        </Link>
      </div>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Signed in as {session.user.name} (@{session.user.handle})
      </p>

      {blogs.length === 0 ? (
        <div className="rounded-md border border-dashed border-zinc-300 px-4 py-10 text-center text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          You don&apos;t have any blogs yet. Create one to start writing.
        </div>
      ) : (
        <ul className="divide-y divide-zinc-200 rounded-md border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
          {blogs.map((blog) => (
            <li
              key={blog.id}
              className="flex items-center justify-between px-4 py-3"
            >
              <div>
                <Link
                  href={`/dashboard/blogs/${blog.id}`}
                  className="font-medium text-zinc-950 underline dark:text-zinc-50"
                >
                  {blog.name}
                </Link>
                <p className="text-sm text-zinc-500">
                  /b/{blog.slug} · {blog.articleCount}{" "}
                  {blog.articleCount === 1 ? "article" : "articles"}
                </p>
              </div>
              <Link
                href={`/dashboard/blogs/${blog.id}`}
                className="text-sm font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
              >
                Open
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-4">
        <Link
          href="/dashboard/notifications"
          className="font-medium text-zinc-950 underline dark:text-zinc-50"
        >
          Notifications
        </Link>
        <Link
          href="/dashboard/trash"
          className="font-medium text-zinc-950 underline dark:text-zinc-50"
        >
          Trash
        </Link>
        <Link
          href="/dashboard/settings"
          className="font-medium text-zinc-950 underline dark:text-zinc-50"
        >
          Account settings
        </Link>
      </div>
    </div>
  );
}
