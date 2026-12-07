import type { Metadata } from "next";
import Link from "next/link";
import { BlogForm } from "@/components/blog-form";

export const metadata: Metadata = {
  title: "New blog",
};

export default function NewBlogPage() {
  return (
    <main className="mx-auto w-full max-w-xl px-6 py-10">
      <div className="space-y-6">
        <div className="space-y-1">
          <Link
            href="/dashboard"
            className="text-sm font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
          >
            ← Dashboard
          </Link>
          <h1 className="text-2xl font-semibold">New blog</h1>
        </div>
        <BlogForm mode="create" />
      </div>
    </main>
  );
}
