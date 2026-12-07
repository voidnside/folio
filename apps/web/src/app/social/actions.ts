"use server";

import { revalidatePath } from "next/cache";
import { apiDelete, apiErrorMessage, apiPost } from "@/lib/api";
import type { FollowingResponse, LikedResponse } from "@/lib/api-types";

// The buttons stay simple Server Action forms; the hidden `intent` field
// (set from the current state in the component) picks the idempotent API
// method: PUT to ensure the relationship exists, DELETE to remove it.
// The API owns the rules (self-follow rejection, published-only likes).

export async function toggleFollow(formData: FormData): Promise<void> {
  const targetUserId = String(formData.get("targetUserId") ?? "");
  const targetHandle = String(formData.get("targetHandle") ?? "");
  const path = String(formData.get("path") ?? "");
  const intent = String(formData.get("intent") ?? "follow");
  if (!targetUserId) return;

  try {
    if (intent === "unfollow") {
      await apiDelete<FollowingResponse>(`/api/v1/me/follows/${targetUserId}`);
    } else {
      await apiPost<FollowingResponse>(
        `/api/v1/me/follows/${targetUserId}`,
        {},
      );
    }
  } catch (err) {
    // Plain forms have no error surface; match the previous silent-return
    // behavior but leave a trace for debugging.
    console.error("follow action failed:", apiErrorMessage(err) ?? err);
    return;
  }

  if (path) revalidatePath(path);
  revalidatePath("/feed");
  if (targetHandle) revalidatePath(`/@${targetHandle}`);
}

export async function toggleLike(formData: FormData): Promise<void> {
  const postId = String(formData.get("postId") ?? "");
  const path = String(formData.get("path") ?? "");
  const intent = String(formData.get("intent") ?? "like");
  if (!postId) return;

  try {
    if (intent === "unlike") {
      await apiDelete<LikedResponse>(`/api/v1/me/likes/${postId}`);
    } else {
      await apiPost<LikedResponse>(`/api/v1/me/likes/${postId}`, {});
    }
  } catch (err) {
    console.error("like action failed:", apiErrorMessage(err) ?? err);
    return;
  }

  if (path) revalidatePath(path);
}
