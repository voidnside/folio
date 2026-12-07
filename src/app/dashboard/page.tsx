import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireSession } from "@/lib/session";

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

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        Signed in as {session.user.name} (@{session.user.handle})
      </p>
      <div className="rounded-md border border-zinc-200 p-4 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
        Blog and article management arrives in milestone 2.
      </div>
      <Link
        href="/dashboard/settings"
        className="font-medium text-zinc-950 underline dark:text-zinc-50"
      >
        Account settings
      </Link>
    </div>
  );
}
