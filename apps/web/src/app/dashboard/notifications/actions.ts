"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { apiErrorMessage, apiPost } from "@/lib/api";

// Opening an inbox item marks it read and then navigates to its target
// (settled rule: opening marks read).

function invalidTarget(): never {
  throw new Error("Invalid notification target");
}

export async function openNotification(formData: FormData): Promise<void> {
  const key = String(formData.get("key") ?? "");
  const target = String(formData.get("target") ?? "");
  if (!key) return;
  // Internal paths only: reject protocol-relative and absolute URLs so a
  // crafted key can never turn this into an open redirect.
  if (!target.startsWith("/") || target.startsWith("//")) invalidTarget();

  try {
    await apiPost("/api/v1/me/notifications/read", { keys: [key] });
  } catch (err) {
    console.error("mark-read failed:", apiErrorMessage(err) ?? err);
  }
  revalidatePath("/dashboard/notifications");
  redirect(target);
}

export async function markAllNotificationsRead(): Promise<void> {
  try {
    await apiPost("/api/v1/me/notifications/read-all", {});
  } catch (err) {
    console.error("mark-all failed:", apiErrorMessage(err) ?? err);
  }
  revalidatePath("/dashboard/notifications");
}
