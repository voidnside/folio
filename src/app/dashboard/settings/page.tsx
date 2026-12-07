import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireSession } from "@/lib/session";
import { HandleForm } from "@/components/handle-form";

export const metadata: Metadata = {
  title: "Settings",
};

export default function SettingsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <Suspense fallback={<p>Loading settings…</p>}>
        <SettingsContent />
      </Suspense>
    </main>
  );
}

async function SettingsContent() {
  const session = await requireSession();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Account settings</h1>
      <Link
        href="/dashboard"
        className="font-medium text-zinc-950 underline dark:text-zinc-50"
      >
        Back to dashboard
      </Link>
      <section className="space-y-3">
        <h2 className="text-lg font-medium">Profile</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Signed in as {session.user.name} ({session.user.email})
        </p>
        <HandleForm currentHandle={session.user.handle} />
      </section>
    </div>
  );
}
