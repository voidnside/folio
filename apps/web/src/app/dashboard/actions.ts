"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateSlug } from "@/lib/slug";

export type FormState = {
  error?: string;
};

async function requireUser() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  return session?.user ?? null;
}

function required(value: FormDataEntryValue | null, label: string): string {
  const text = String(value ?? "").trim();
  if (!text) {
    throw new ValidationError(`${label} is required.`);
  }
  return text;
}

class ValidationError extends Error {}

function stateFromError(err: unknown): FormState {
  if (err instanceof ValidationError) {
    return { error: err.message };
  }
  throw err;
}

export async function createBlog(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const user = await requireUser();
    if (!user) {
      return { error: "You must be signed in." };
    }

    const name = required(formData.get("name"), "Name");
    const description = String(formData.get("description") ?? "").trim();
    const slugResult = validateSlug(
      String(formData.get("slug") ?? ""),
      name,
    );
    if (!slugResult.ok) {
      return { error: slugResult.error };
    }

    const existing = await prisma.blog.findUnique({
      where: { slug: slugResult.slug },
      select: { id: true },
    });
    if (existing) {
      return { error: "That blog URL is already in use." };
    }

    const blog = await prisma.blog.create({
      data: {
        name,
        slug: slugResult.slug,
        description: description || null,
        ownerId: user.id,
      },
    });

    revalidatePath("/dashboard");
    redirect(`/dashboard/blogs/${blog.id}`);
  } catch (err) {
    return stateFromError(err);
  }
}

export async function updateBlog(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const user = await requireUser();
    if (!user) {
      return { error: "You must be signed in." };
    }

    const blogId = String(formData.get("blogId") ?? "");
    const blog = await prisma.blog.findFirst({
      where: { id: blogId, ownerId: user.id },
      select: { id: true },
    });
    if (!blog) {
      return { error: "Blog not found." };
    }

    const name = required(formData.get("name"), "Name");
    const description = String(formData.get("description") ?? "").trim();

    // The slug is intentionally not accepted here: blog URLs are set at
    // creation and not changed until slug-redirect behavior is decided.
    await prisma.blog.update({
      where: { id: blog.id },
      data: { name, description: description || null },
    });

    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/blogs/${blog.id}`);
    return {};
  } catch (err) {
    return stateFromError(err);
  }
}

export async function createPost(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const user = await requireUser();
    if (!user) {
      return { error: "You must be signed in." };
    }

    const blogId = String(formData.get("blogId") ?? "");
    const blog = await prisma.blog.findFirst({
      where: { id: blogId, ownerId: user.id },
      select: { id: true },
    });
    if (!blog) {
      return { error: "Blog not found." };
    }

    const title = required(formData.get("title"), "Title");
    const slugResult = validateSlug(String(formData.get("slug") ?? ""), title);
    if (!slugResult.ok) {
      return { error: slugResult.error };
    }

    const existing = await prisma.post.findUnique({
      where: { blogId_slug: { blogId: blog.id, slug: slugResult.slug } },
      select: { id: true },
    });
    if (existing) {
      return { error: "An article with that URL already exists in this blog." };
    }

    const excerpt = String(formData.get("excerpt") ?? "").trim();
    const body = String(formData.get("body") ?? "");

    const post = await prisma.post.create({
      data: {
        title,
        slug: slugResult.slug,
        excerpt: excerpt || null,
        body,
        blogId: blog.id,
        authorId: user.id,
      },
    });

    revalidatePath(`/dashboard/blogs/${blog.id}`);
    redirect(`/dashboard/blogs/${blog.id}/posts/${post.id}`);
  } catch (err) {
    return stateFromError(err);
  }
}

// Saves a draft, and optionally publishes it when the submit button carries
// intent=publish. Slug changes are rejected here: slugs are set once.
export async function savePost(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const user = await requireUser();
    if (!user) {
      return { error: "You must be signed in." };
    }

    const blogId = String(formData.get("blogId") ?? "");
    const postId = String(formData.get("postId") ?? "");
    const post = await prisma.post.findFirst({
      where: { id: postId, blogId, blog: { ownerId: user.id } },
    });
    if (!post) {
      return { error: "Article not found." };
    }

    // Editing published articles is an open product decision; only drafts
    // can be changed until it is settled (docs/product-brief.md).
    if (post.status !== "DRAFT") {
      return {
        error: "Editing published articles isn't available yet.",
      };
    }

    const title = required(formData.get("title"), "Title");
    const excerpt = String(formData.get("excerpt") ?? "").trim();
    const body = String(formData.get("body") ?? "");

    const intent = String(formData.get("intent") ?? "save");
    const publish = intent === "publish";

    if (publish && !body.trim()) {
      return { error: "Add article content before publishing." };
    }

    // Excerpt rule (settled for v1): optional; on publish, fall back to the
    // first ~200 characters of the body.
    const excerptFallback = body.trim().slice(0, 200);
    const nextExcerpt = excerpt || (publish ? excerptFallback : null);

    await prisma.post.update({
      where: { id: post.id },
      data: {
        title,
        excerpt: nextExcerpt,
        body,
        ...(publish
          ? {
              status: "PUBLISHED" as const,
              publishedAt: post.publishedAt ?? new Date(),
            }
          : {}),
      },
    });

    revalidatePath(`/dashboard/blogs/${blogId}`);
    revalidatePath(`/dashboard/blogs/${blogId}/posts/${postId}`);
    return {};
  } catch (err) {
    return stateFromError(err);
  }
}
