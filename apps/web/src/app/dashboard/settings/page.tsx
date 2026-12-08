import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireSession } from "@/lib/session";
import { apiGet } from "@/lib/api";
import type { SessionItem } from "@/lib/api-types";
import { formatDate } from "@/lib/format";
import { HandleForm } from "@/components/handle-form";
import { revokeOtherSessions, revokeSession } from "./sessions";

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
  const sessions = await apiGet<SessionItem[]>("/api/v1/me/sessions");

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

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Active sessions</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Signed-in devices for this account. IP addresses are never shown.
        </p>
        <ul className="space-y-2">
          {sessions.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-zinc-200 px-4 py-3 dark:border-zinc-800"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {item.userAgent ?? "Unknown device"}
                  {item.current && (
                    <span className="ml-2 rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                      this device
                    </span>
                  )}
                </p>
                <p className="text-xs text-zinc-500">
                  Signed in {formatDate(item.createdAt)} · expires{" "}
                  {formatDate(item.expiresAt)}
                </p>
              </div>
              {!item.current && (
                <form action={revokeSession}>
                  <input type="hidden" name="sessionId" value={item.id} />
                  <button
                    type="submit"
                    className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                  >
                    Sign out
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
        {sessions.some((item) => !item.current) && (
          <form action={revokeOtherSessions}>
            <button
              type="submit"
              className="text-sm font-medium text-zinc-600 underline hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
            >
              Sign out all other devices
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
