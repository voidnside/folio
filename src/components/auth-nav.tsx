import Link from "next/link";
import { Suspense } from "react";
import { getSession } from "@/lib/session";
import { SignOutButton } from "./sign-out-button";

// The session read sits behind a Suspense boundary so the static shell can
// prerender with Cache Components enabled.
export function AuthNav() {
  return (
    <Suspense fallback={<span className="text-sm text-zinc-400">…</span>}>
      <AuthNavContent />
    </Suspense>
  );
}

async function AuthNavContent() {
  const session = await getSession();

  if (!session) {
    return (
      <nav className="flex items-center gap-4 text-sm font-medium">
        <Link
          href="/sign-in"
          className="text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
        >
          Sign in
        </Link>
        <Link
          href="/sign-up"
          className="rounded-md bg-zinc-950 px-3 py-1.5 text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-300"
        >
          Sign up
        </Link>
      </nav>
    );
  }

  return (
    <nav className="flex items-center gap-4 text-sm font-medium">
      <span className="text-zinc-500 dark:text-zinc-400">
        @{session.user.handle}
      </span>
      <Link
        href="/dashboard"
        className="text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
      >
        Dashboard
      </Link>
      <SignOutButton />
    </nav>
  );
}
