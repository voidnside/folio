"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateHandle } from "@/lib/handle";

export type HandleChangeState = {
  error?: string;
  success?: boolean;
};

export async function changeHandle(
  _prev: HandleChangeState,
  formData: FormData,
): Promise<HandleChangeState> {
  // Authorize from the session, never from client input.
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session) {
    return { error: "You must be signed in." };
  }

  const result = validateHandle(String(formData.get("handle") ?? ""));
  if (!result.ok) {
    return { error: result.error };
  }

  const existing = await prisma.user.findUnique({
    where: { handle: result.handle },
    select: { id: true },
  });
  if (existing && existing.id !== session.user.id) {
    return { error: "That handle is already taken." };
  }
  if (existing) {
    return { success: true };
  }

  try {
    await prisma.user.update({
      where: { id: session.user.id },
      data: { handle: result.handle },
    });
  } catch (err) {
    // Unique-constraint backstop for a concurrent change.
    if ((err as { code?: string }).code === "P2002") {
      return { error: "That handle is already taken." };
    }
    throw err;
  }

  revalidatePath("/", "layout");
  return { success: true };
}
