"use client";

import { useActionState, useState } from "react";
import { createPost, savePost, type FormState } from "@/app/dashboard/actions";
import { slugify } from "@/lib/slug";

type PostEditorProps = {
  blogId: string;
} & (
  | { mode: "create" }
  | {
      mode: "edit";
      postId: string;
      initial: {
        title: string;
        slug: string;
        excerpt: string;
        body: string;
      };
    }
);

export function PostEditor(props: PostEditorProps) {
  const action = props.mode === "create" ? createPost : savePost;
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    action,
    {},
  );

  const initialTitle = props.mode === "edit" ? props.initial.title : "";
  const [title, setTitle] = useState(initialTitle);
  const [slug, setSlug] = useState(props.mode === "edit" ? props.initial.slug : "");
  const [slugEdited, setSlugEdited] = useState(props.mode === "edit");

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="blogId" value={props.blogId} />
      {props.mode === "edit" && (
        <input type="hidden" name="postId" value={props.postId} />
      )}
      {state.error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
      <div className="space-y-1">
        <label htmlFor="title" className="block text-sm font-medium">
          Title
        </label>
        <input
          id="title"
          name="title"
          type="text"
          required
          value={title}
          onChange={(event) => {
            const next = event.target.value;
            setTitle(next);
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
            placeholder="auto-generated-from-title"
            className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-black"
          />
          <p className="text-xs text-zinc-500">
            Set when the article is created; it can&apos;t be changed later.
            Leave blank to use the title.
          </p>
        </div>
      ) : (
        <div className="space-y-1">
          <span className="block text-sm font-medium">URL slug</span>
          <p className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            {props.initial.slug}
          </p>
          <p className="text-xs text-zinc-500">
            Set once when the article is created.
          </p>
        </div>
      )}

      <div className="space-y-1">
        <label htmlFor="excerpt" className="block text-sm font-medium">
          Excerpt <span className="font-normal text-zinc-500">(optional)</span>
        </label>
        <textarea
          id="excerpt"
          name="excerpt"
          rows={2}
          defaultValue={props.mode === "edit" ? props.initial.excerpt : ""}
          placeholder="Short summary for feed listings. On publish, falls back to the start of the article."
          className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-black"
        />
      </div>

      <div className="space-y-1">
        <label htmlFor="body" className="block text-sm font-medium">
          Article <span className="font-normal text-zinc-500">(Markdown)</span>
        </label>
        <textarea
          id="body"
          name="body"
          rows={18}
          defaultValue={props.mode === "edit" ? props.initial.body : ""}
          placeholder="# Start writing…"
          className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-sm dark:border-zinc-700 dark:bg-black"
        />
      </div>

      <div className="flex gap-3">
        <button
          type="submit"
          name="intent"
          value="save"
          disabled={pending}
          className="rounded-md bg-zinc-950 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-300"
        >
          {pending ? "Saving…" : "Save draft"}
        </button>
        {props.mode === "edit" && (
          <button
            type="submit"
            name="intent"
            value="publish"
            disabled={pending}
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            Publish
          </button>
        )}
      </div>
      {props.mode === "edit" && (
        <p className="text-xs text-zinc-500">
          Publish saves your changes and makes the article public. Drafts are
          only visible to you.
        </p>
      )}
    </form>
  );
}
