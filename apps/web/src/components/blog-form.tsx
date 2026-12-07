"use client";

import { useActionState, useState } from "react";
import { createBlog, updateBlog, type FormState } from "@/app/dashboard/actions";
import { slugify } from "@/lib/slug";

type BlogFormProps =
  | { mode: "create" }
  | {
      mode: "edit";
      blogId: string;
      initial: { name: string; description: string; slug: string };
    };

export function BlogForm(props: BlogFormProps) {
  const action = props.mode === "create" ? createBlog : updateBlog;
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    action,
    {},
  );

  const initialName = props.mode === "edit" ? props.initial.name : "";
  const [name, setName] = useState(initialName);
  const [slug, setSlug] = useState(props.mode === "edit" ? props.initial.slug : "");
  const [slugEdited, setSlugEdited] = useState(props.mode === "edit");

  return (
    <form action={formAction} className="space-y-4">
      {props.mode === "edit" && (
        <input type="hidden" name="blogId" value={props.blogId} />
      )}
      {state.error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
      <div className="space-y-1">
        <label htmlFor="name" className="block text-sm font-medium">
          Name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          value={name}
          onChange={(event) => {
            const next = event.target.value;
            setName(next);
            if (!slugEdited) {
              setSlug(slugify(next));
            }
          }}
          className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-black"
        />
      </div>

      {props.mode === "create" ? (
        <div className="space-y-1">
          <label htmlFor="slug" className="block text-sm font-medium">
            URL slug
          </label>
          <input
            id="slug"
            name="slug"
            type="text"
            value={slug}
            onChange={(event) => {
              setSlugEdited(true);
              setSlug(event.target.value);
            }}
            placeholder="auto-generated-from-name"
            className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-black"
          />
          <p className="text-xs text-zinc-500">
            Your blog lives at /b/this-slug. Leave blank to use the name.
          </p>
        </div>
      ) : (
        <div className="space-y-1">
          <span className="block text-sm font-medium">URL slug</span>
          <p className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            /b/{props.initial.slug}
          </p>
          <p className="text-xs text-zinc-500">
            Slugs are set when the blog is created and don&apos;t change yet.
          </p>
        </div>
      )}

      <div className="space-y-1">
        <label htmlFor="description" className="block text-sm font-medium">
          Description <span className="font-normal text-zinc-500">(optional)</span>
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          defaultValue={props.mode === "edit" ? props.initial.description : ""}
          className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-black"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-zinc-950 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-300"
      >
        {pending
          ? "Saving…"
          : props.mode === "create"
            ? "Create blog"
            : "Save changes"}
      </button>
    </form>
  );
}
