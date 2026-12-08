"use server";

import { revalidatePath } from "next/cache";
import { apiDelete, apiErrorMessage } from "@/lib/api";

// Session controls: revoke one device or sign out everywhere else.

export async function revokeSession(formData: FormData): Promise<void> {
  const sessionId = String(formData.get("sessionId") ?? "");
  if (!sessionId) return;
  try {
    await apiDelete(`/api/v1/me/sessions/${sessionId}`);
    revalidatePath("/dashboard/settings");
  } catch (err) {
    console.error("revoke session failed:", apiErrorMessage(err) ?? err);
  }
}

export async function revokeOtherSessions(): Promise<void> {
  try {
    await apiDelete("/api/v1/me/sessions");
    revalidatePath("/dashboard/settings");
  } catch (err) {
    console.error("revoke other sessions failed:", apiErrorMessage(err) ?? err);
  }
}
