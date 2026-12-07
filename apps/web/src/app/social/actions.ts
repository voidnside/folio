"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function requireUserId(): Promise<string | null> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  return session?.user.id ?? null;
}

// Toggle a follow. Self-follows are ignored. The relationship uniqueness
// (follower, following) is enforced by the database.
export async function toggleFollow(formData: FormData): Promise<void> {
  const userId = await requireUserId();
  if (!userId) return;

  const targetUserId = String(formData.get("targetUserId") ?? "");
  const targetHandle = String(formData.get("targetHandle") ?? "");
  const path = String(formData.get("path") ?? "");
  if (!targetUserId || targetUserId === userId) return;

  const existing = await prisma.authorFollow.findUnique({
    where: {
      followerId_followingId: { followerId: userId, followingId: targetUserId },
    },
    select: { id: true },
  });

  if (existing) {
    await prisma.authorFollow.delete({ where: { id: existing.id } });
  } else {
    try {
      await prisma.authorFollow.create({
        data: { followerId: userId, followingId: targetUserId },
      });
    } catch (err) {
      // A concurrent duplicate follow is a harmless race: the relationship
      // already exists.
      if ((err as { code?: string }).code !== "P2002") throw err;
    }
  }

  if (path) revalidatePath(path);
  revalidatePath("/feed");
  if (targetHandle) revalidatePath(`/@${targetHandle}`);
}

// Toggle a like. Only published posts can be liked; drafts are rejected
// close to the data regardless of what the UI shows.
export async function toggleLike(formData: FormData): Promise<void> {
  const userId = await requireUserId();
  if (!userId) return;

  const postId = String(formData.get("postId") ?? "");
  const path = String(formData.get("path") ?? "");
  if (!postId) return;

  const post = await prisma.post.findFirst({
    where: { id: postId, status: "PUBLISHED" },
    select: { id: true },
  });
  if (!post) return;

  const existing = await prisma.like.findUnique({
    where: { userId_postId: { userId, postId } },
    select: { id: true },
  });

  if (existing) {
    await prisma.like.delete({ where: { id: existing.id } });
  } else {
    try {
      await prisma.like.create({ data: { userId, postId } });
    } catch (err) {
      if ((err as { code?: string }).code !== "P2002") throw err;
    }
  }

  if (path) revalidatePath(path);
}
