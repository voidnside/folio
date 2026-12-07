import Link from "next/link";
import { toggleFollow } from "@/app/social/actions";

// Plain form + server action: works without client JavaScript and
// re-renders the page (with fresh state) after each toggle.
export function FollowButton({
  targetUserId,
  targetHandle,
  signedIn,
  following,
  isSelf,
}: {
  targetUserId: string;
  targetHandle: string;
  signedIn: boolean;
  following: boolean;
  isSelf: boolean;
}) {
  if (isSelf) {
    return null;
  }

  if (!signedIn) {
    return (
      <Link
        href="/sign-in"
        className="rounded-md bg-zinc-950 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-300"
      >
        Sign in to follow
      </Link>
    );
  }

  return (
    <form action={toggleFollow}>
      <input type="hidden" name="targetUserId" value={targetUserId} />
      <input type="hidden" name="targetHandle" value={targetHandle} />
      <input type="hidden" name="path" value={`/@${targetHandle}`} />
      <input
        type="hidden"
        name="intent"
        value={following ? "unfollow" : "follow"}
      />
      <button
        type="submit"
        className={
          following
            ? "rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
            : "rounded-md bg-zinc-950 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-300"
        }
      >
        {following ? "Following" : "Follow"}
      </button>
    </form>
  );
}
