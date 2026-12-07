import "server-only";

import { prisma } from "./prisma";

// Public reads: drafts are never exposed; only `published` posts appear.

export async function getPublicAuthor(handle: string) {
  return prisma.user.findUnique({
    where: { handle },
    select: {
      id: true,
      name: true,
      handle: true,
      blogs: {
        orderBy: { createdAt: "asc" },
        select: {
          name: true,
          slug: true,
          description: true,
          _count: {
            select: { posts: { where: { status: "PUBLISHED" } } },
          },
        },
      },
      posts: {
        where: { status: "PUBLISHED" },
        orderBy: { publishedAt: "desc" },
        select: {
          title: true,
          slug: true,
          excerpt: true,
          publishedAt: true,
          blog: { select: { name: true, slug: true } },
        },
      },
    },
  });
}

export async function getPublicBlog(slug: string) {
  return prisma.blog.findUnique({
    where: { slug },
    select: {
      name: true,
      slug: true,
      description: true,
      owner: { select: { name: true, handle: true } },
      posts: {
        where: { status: "PUBLISHED" },
        orderBy: { publishedAt: "desc" },
        select: {
          title: true,
          slug: true,
          excerpt: true,
          publishedAt: true,
        },
      },
    },
  });
}

export async function getPublicPost(blogSlug: string, postSlug: string) {
  return prisma.post.findFirst({
    where: {
      slug: postSlug,
      status: "PUBLISHED",
      blog: { slug: blogSlug },
    },
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      body: true,
      publishedAt: true,
      blog: { select: { name: true, slug: true } },
      author: { select: { name: true, handle: true } },
    },
  });
}
