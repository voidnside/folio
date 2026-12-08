"use client";

import { useActionState } from "react";
import type { PurgeState } from "@/app/dashboard/trash/actions";

// Permanent deletion: the password field is the re-authentication step and
// doubles as the explicit confirmation (settled rule).
export function PurgeForm({
  action,
  idField,
  idValue,
}: {
  action: (prev: PurgeState, formData: FormData) => Promise<PurgeState>;
  idField: "blogId" | "articleId";
  idValue: string;
}) {
  const [state, formAction, pending] = useActionState<PurgeState, FormData>(
    action,
    {},
  );

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name={idField} value={idValue} />
      <label
        htmlFor={`purge-pw-${idValue}`}
        className="block text-xs text-zinc-500"
      >
        Password
      </label>
      <div className="flex items-center gap-2">
        <input
          id={`purge-pw-${idValue}`}
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="w-40 rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-black"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-md border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
        >
          {pending ? "Deleting…" : "Delete permanently"}
        </button>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
    </form>
  );
}
