import Link from "next/link";
import { toggleLike } from "@/app/social/actions";

// The like total is public (settled decision); the toggle itself requires
// sign-in.
export function LikeButton({
  postId,
  path,
  likeCount,
  liked,
  signedIn,
}: {
  postId: string;
  path: string;
  likeCount: number;
  liked: boolean;
  signedIn: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      {signedIn ? (
        <form action={toggleLike}>
          <input type="hidden" name="postId" value={postId} />
          <input type="hidden" name="path" value={path} />
          <input
            type="hidden"
            name="intent"
            value={liked ? "unlike" : "like"}
          />
          <button
            type="submit"
            className={
              liked
                ? "rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                : "rounded-md bg-zinc-950 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-300"
            }
          >
            {liked ? "Liked" : "Like"}
          </button>
        </form>
      ) : (
        <Link
          href="/sign-in"
          className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
        >
          Sign in to like
        </Link>
      )}
      <span className="text-sm text-zinc-500">
        {likeCount} {likeCount === 1 ? "like" : "likes"}
      </span>
    </div>
  );
}
