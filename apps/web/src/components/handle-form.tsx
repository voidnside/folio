"use client";

import { useActionState } from "react";
import {
  changeHandle,
  type HandleChangeState,
} from "@/app/dashboard/settings/actions";

export function HandleForm({ currentHandle }: { currentHandle: string }) {
  const [state, action, pending] = useActionState<
    HandleChangeState,
    FormData
  >(changeHandle, {});

  return (
    <form action={action} className="space-y-4">
      <div className="space-y-1">
        <label htmlFor="handle" className="block text-sm font-medium">
          Handle
        </label>
        <input
          id="handle"
          name="handle"
          type="text"
          required
          defaultValue={currentHandle}
          autoComplete="username"
          className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-black"
        />
        <p className="text-xs text-zinc-500">
          3–24 characters: lowercase letters, numbers, and underscores. Your
          author page URL uses this handle.
        </p>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="text-sm text-green-700 dark:text-green-400">
          Handle updated.
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-zinc-950 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-300"
      >
        {pending ? "Saving…" : "Save handle"}
      </button>
    </form>
  );
}
