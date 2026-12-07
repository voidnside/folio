import "server-only";

import { notFound } from "next/navigation";
import { prisma } from "./prisma";

export async function getBlogsForUser(userId: string) {
  return prisma.blog.findMany({
    where: { ownerId: userId },
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { posts: true } } },
  });
}

// Pages: returns the blog only when the session user owns it, otherwise 404.
export async function getOwnedBlog(blogId: string, userId: string) {
  const blog = await prisma.blog.findFirst({
    where: { id: blogId, ownerId: userId },
    include: {
      posts: { orderBy: { updatedAt: "desc" } },
    },
  });
  if (!blog) {
    notFound();
  }
  return blog;
}

export async function getOwnedPost(postId: string, blogId: string, userId: string) {
  const post = await prisma.post.findFirst({
    where: {
      id: postId,
      blogId,
      blog: { ownerId: userId },
    },
  });
  if (!post) {
    notFound();
  }
  return post;
}
