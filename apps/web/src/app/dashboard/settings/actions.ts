"use server";

import { revalidatePath } from "next/cache";
import { apiErrorMessage, apiPatch } from "@/lib/api";
import type { HandleResponse } from "@/lib/api-types";

export type HandleChangeState = {
  error?: string;
  success?: boolean;
};

export async function changeHandle(
  _prev: HandleChangeState,
  formData: FormData,
): Promise<HandleChangeState> {
  try {
    await apiPatch<HandleResponse>("/api/v1/me/handle", {
      handle: String(formData.get("handle") ?? ""),
    });
    revalidatePath("/", "layout");
    return { success: true };
  } catch (err) {
    const message = apiErrorMessage(err);
    if (message) return { error: message };
    throw err;
  }
}
