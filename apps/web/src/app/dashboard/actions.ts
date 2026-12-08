"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { apiDelete, apiErrorMessage, apiPatch, apiPost } from "@/lib/api";
import type {
  ArticleCreateResponse,
  BlogCreateResponse,
} from "@/lib/api-types";

// Thin adapters: forms keep posting to Server Actions, which call the API —
// no database access in the web app. Validation and authorization live in
// the API. The pattern in each action is: API failure → form error state;
// any other error (including redirect() results) → rethrown untouched.

export type FormState = {
  error?: string;
};

export async function createBlog(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const blog = await apiPost<BlogCreateResponse>("/api/v1/me/blogs", {
      name: String(formData.get("name") ?? ""),
      slug: String(formData.get("slug") ?? ""),
      description: String(formData.get("description") ?? ""),
    });
    revalidatePath("/dashboard");
    redirect(`/dashboard/blogs/${blog.id}`);
  } catch (err) {
    const message = apiErrorMessage(err);
    if (message) return { error: message };
    throw err;
  }
}

export async function updateBlog(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const blogId = String(formData.get("blogId") ?? "");
  try {
    await apiPatch(`/api/v1/me/blogs/${blogId}`, {
      name: String(formData.get("name") ?? ""),
      description: String(formData.get("description") ?? ""),
    });
    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/blogs/${blogId}`);
    return {};
  } catch (err) {
    const message = apiErrorMessage(err);
    if (message) return { error: message };
    throw err;
  }
}

export async function createPost(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const blogId = String(formData.get("blogId") ?? "");
  try {
    const post = await apiPost<ArticleCreateResponse>(
      `/api/v1/me/blogs/${blogId}/articles`,
      {
        title: String(formData.get("title") ?? ""),
        slug: String(formData.get("slug") ?? ""),
        excerpt: String(formData.get("excerpt") ?? ""),
        body: String(formData.get("body") ?? ""),
      },
    );
    revalidatePath(`/dashboard/blogs/${blogId}`);
    redirect(`/dashboard/blogs/${blogId}/posts/${post.id}`);
  } catch (err) {
    const message = apiErrorMessage(err);
    if (message) return { error: message };
    throw err;
  }
}

// Saves a draft, or saves and publishes when the submit button carries
// intent=publish (same form contract as before; no slug is ever sent,
// because slugs are set once at creation).
export async function savePost(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const blogId = String(formData.get("blogId") ?? "");
  const postId = String(formData.get("postId") ?? "");
  const intent = String(formData.get("intent") ?? "save");
  const payload = {
    title: String(formData.get("title") ?? ""),
    excerpt: String(formData.get("excerpt") ?? ""),
    body: String(formData.get("body") ?? ""),
  };

  try {
    if (intent === "publish") {
      await apiPost(`/api/v1/me/articles/${postId}/publish`, payload);
    } else {
      await apiPatch(`/api/v1/me/articles/${postId}`, payload);
    }
    revalidatePath(`/dashboard/blogs/${blogId}`);
    revalidatePath(`/dashboard/blogs/${blogId}/posts/${postId}`);
    return {};
  } catch (err) {
    const message = apiErrorMessage(err);
    if (message) return { error: message };
    throw err;
  }
}

// Soft delete (moves to Trash; restorable). No password needed — only
// permanent purge requires re-authentication.
export async function deleteBlog(formData: FormData): Promise<void> {
  const blogId = String(formData.get("blogId") ?? "");
  if (!blogId) return;
  try {
    await apiDelete(`/api/v1/me/blogs/${blogId}`);
    revalidatePath("/dashboard");
    redirect("/dashboard");
  } catch (err) {
    const message = apiErrorMessage(err);
    if (message) {
      console.error("delete blog failed:", message);
      return;
    }
    throw err; // never swallow redirect()
  }
}

export async function deleteArticle(formData: FormData): Promise<void> {
  const articleId = String(formData.get("articleId") ?? "");
  const blogId = String(formData.get("blogId") ?? "");
  if (!articleId) return;
  try {
    await apiDelete(`/api/v1/me/articles/${articleId}`);
    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/blogs/${blogId}`);
    redirect(`/dashboard/blogs/${blogId}`);
  } catch (err) {
    const message = apiErrorMessage(err);
    if (message) {
      console.error("delete article failed:", message);
      return;
    }
    throw err; // never swallow redirect()
  }
}
