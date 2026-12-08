"use server";

import { revalidatePath } from "next/cache";
import { apiErrorMessage, apiPost } from "@/lib/api";

// Restore and permanent purge from the trash view. Purge requires password
// re-authentication (settled rule); the API owns the verification.

export type PurgeState = { error?: string };

function idFrom(formData: FormData, name: string): string {
  return String(formData.get(name) ?? "");
}

// Restore is a plain form action (no user-facing error state needed; a
// failure is logged and the trash view simply reloads unchanged).
export async function restoreBlog(formData: FormData): Promise<void> {
  const blogId = idFrom(formData, "blogId");
  try {
    await apiPost(`/api/v1/me/blogs/${blogId}/restore`, {});
    revalidatePath("/dashboard/trash");
    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/blogs/${blogId}`);
  } catch (err) {
    console.error("restore blog failed:", apiErrorMessage(err) ?? err);
  }
}

export async function restoreArticle(formData: FormData): Promise<void> {
  const articleId = idFrom(formData, "articleId");
  try {
    await apiPost(`/api/v1/me/articles/${articleId}/restore`, {});
    revalidatePath("/dashboard/trash");
    revalidatePath("/dashboard");
  } catch (err) {
    console.error("restore article failed:", apiErrorMessage(err) ?? err);
  }
}

export async function purgeBlog(
  _prev: PurgeState,
  formData: FormData,
): Promise<PurgeState> {
  const blogId = idFrom(formData, "blogId");
  try {
    await apiPost(`/api/v1/me/blogs/${blogId}/purge`, {
      password: String(formData.get("password") ?? ""),
    });
    revalidatePath("/dashboard/trash");
    revalidatePath("/dashboard");
    return {};
  } catch (err) {
    const message = apiErrorMessage(err);
    if (message) return { error: message };
    throw err;
  }
}

export async function purgeArticle(
  _prev: PurgeState,
  formData: FormData,
): Promise<PurgeState> {
  const articleId = idFrom(formData, "articleId");
  try {
    await apiPost(`/api/v1/me/articles/${articleId}/purge`, {
      password: String(formData.get("password") ?? ""),
    });
    revalidatePath("/dashboard/trash");
    revalidatePath("/dashboard");
    return {};
  } catch (err) {
    const message = apiErrorMessage(err);
    if (message) return { error: message };
    throw err;
  }
}
