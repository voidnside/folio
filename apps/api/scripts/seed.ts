// Idempotent demo seed: Alice (author) and Bob (reader) with a blog,
// published + draft articles, a follow, a like, and matching notifications.
//
// Run: pnpm --dir apps/api seed
// Requires DEMO_SEED_PASSWORD in .env (never a literal in code/docs).
// Existing rows are respected: re-running never resets accounts, passwords,
// or already-created content.
import "dotenv/config";
import { randomUUID } from "node:crypto";

import { hashPassword } from "better-auth/crypto";
import { prisma } from "../src/db";

function requireSeedPassword(): string {
  const value = process.env.DEMO_SEED_PASSWORD;
  if (!value) {
    throw new Error(
      "DEMO_SEED_PASSWORD is not set — add it to .env before seeding.",
    );
  }
  return value;
}

const password = requireSeedPassword();

const stats = { usersCreated: 0, rowsCreated: 0, skipped: 0 };

async function ensureUser(spec: {
  email: string;
  name: string;
  handle: string;
}) {
  const existing = await prisma.user.findUnique({
    where: { email: spec.email },
  });
  if (existing) {
    stats.skipped += 1;
    if (!existing.emailVerified) {
      await prisma.user.update({
        where: { id: existing.id },
        data: { emailVerified: true },
      });
    }
    return existing;
  }

  const user = await prisma.user.create({
    data: {
      id: `usr_${randomUUID()}`,
      email: spec.email,
      name: spec.name,
      handle: spec.handle,
      emailVerified: true,
    },
  });
  const passwordHash = await hashPassword(password);
  await prisma.account.create({
    data: {
      id: `acc_${randomUUID()}`,
      userId: user.id,
      accountId: user.id,
      providerId: "credential",
      password: passwordHash,
    },
  });
  stats.usersCreated += 1;
  return user;
}

async function ensureBlog(spec: {
  slug: string;
  name: string;
  description: string;
  ownerId: string;
}) {
  const existing = await prisma.blog.findUnique({
    where: { slug: spec.slug },
  });
  if (existing) {
    stats.skipped += 1;
    return existing;
  }
  const blog = await prisma.blog.create({ data: spec });
  stats.rowsCreated += 1;
  return blog;
}

async function ensurePost(spec: {
  blogId: string;
  authorId: string;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  publishedAt: Date | null;
}) {
  const existing = await prisma.post.findUnique({
    where: { blogId_slug: { blogId: spec.blogId, slug: spec.slug } },
  });
  if (existing) {
    stats.skipped += 1;
    return existing;
  }
  const post = await prisma.post.create({
    data: {
      title: spec.title,
      slug: spec.slug,
      excerpt: spec.excerpt,
      body: spec.body,
      status: spec.publishedAt ? "PUBLISHED" : "DRAFT",
      publishedAt: spec.publishedAt,
      blogId: spec.blogId,
      authorId: spec.authorId,
    },
  });
  stats.rowsCreated += 1;
  return post;
}

async function ensureNotification(spec: {
  userId: string;
  type: "FOLLOW" | "LIKE" | "ARTICLE";
  actorId?: string;
  articleId?: string;
}) {
  const existing = await prisma.notification.findFirst({
    where: {
      userId: spec.userId,
      type: spec.type,
      actorId: spec.actorId ?? null,
      articleId: spec.articleId ?? null,
    },
    select: { id: true },
  });
  if (existing) {
    stats.skipped += 1;
    return;
  }
  await prisma.notification.create({
    data: {
      userId: spec.userId,
      type: spec.type,
      actorId: spec.actorId,
      articleId: spec.articleId,
    },
  });
  stats.rowsCreated += 1;
}

const alice = await ensureUser({
  email: "alice@example.com",
  name: "Alice Writer",
  handle: "alice_writes",
});
const bob = await ensureUser({
  email: "bob@example.com",
  name: "Bob Reader",
  handle: "bob_reads",
});

const blog = await ensureBlog({
  slug: "notes-thoughts",
  name: "Notes & Thoughts",
  description: "Alice's long-form notes on writing and the web.",
  ownerId: alice.id,
});

const helloWorld = await ensurePost({
  blogId: blog.id,
  authorId: alice.id,
  title: "Hello World",
  slug: "hello-world",
  excerpt: "What this blog is for, and why long-form writing still matters.",
  body: `# Hello World

This is **Social Blogging** in one place: a quiet home for long-form
articles, with a feed built from the *authors you follow* rather than an
algorithm.

- Markdown in, Markdown out — no HTML tricks.
- Drafts stay private until you publish them.
- Every published edit keeps its history.

> Writing is thinking. The blog is just where the thinking lands.
`,
  publishedAt: new Date("2026-12-01T10:00:00Z"),
});

await ensurePost({
  blogId: blog.id,
  authorId: alice.id,
  title: "Writing in public",
  slug: "writing-in-public",
  excerpt: "Why publishing imperfect drafts in public beats polishing forever.",
  body: `# Writing in public

Publishing on a schedule beats publishing when perfect:

1. Deadlines clarify what matters.
2. Readers reply, and the reply teaches more than another edit.
3. An archive you maintain is a record of how your thinking changed.

Start small: one article a month is a real cadence.
`,
  publishedAt: new Date("2026-12-05T10:00:00Z"),
});

await ensurePost({
  blogId: blog.id,
  authorId: alice.id,
  title: "An unreleased idea",
  slug: "unreleased-idea",
  excerpt: "",
  body: "# An unreleased idea\n\nStill a draft — only Alice can see this.",
  publishedAt: null,
});

// Fixtures the public-API tests assert against: one published article whose
// markup must render as literal text, and one draft that must never appear
// in public listings.
await ensurePost({
  blogId: blog.id,
  authorId: alice.id,
  title: "XSS and GFM test",
  slug: "xss-test",
  excerpt: "<script>alert(1)</script> Some **bold** text and ~~struck~~ text.",
  body: `<script>alert(1)</script> Some **bold** text and ~~struck~~ text.

| a | b |
|---|---|
| 1 | 2 |

The literal script tag above must render as text, never execute.
`,
  publishedAt: new Date("2026-12-07T10:00:00Z"),
});

await ensurePost({
  blogId: blog.id,
  authorId: alice.id,
  title: "Draft two",
  slug: "draft-two",
  excerpt: "",
  body: "# Draft two\n\nA second draft — never listed publicly.",
  publishedAt: null,
});

// Relationship + notification baseline.
const follow = await prisma.authorFollow.findUnique({
  where: { followerId_followingId: { followerId: bob.id, followingId: alice.id } },
});
if (!follow) {
  await prisma.authorFollow.create({
    data: { followerId: bob.id, followingId: alice.id },
  });
  await ensureNotification({
    userId: alice.id,
    type: "FOLLOW",
    actorId: bob.id,
  });
  stats.rowsCreated += 1;
} else {
  stats.skipped += 1;
  // Backfill the inbox event for a pre-existing follow.
  await ensureNotification({
    userId: alice.id,
    type: "FOLLOW",
    actorId: bob.id,
  });
}

const like = await prisma.like.findUnique({
  where: { userId_postId: { userId: bob.id, postId: helloWorld.id } },
});
if (!like) {
  await prisma.like.create({
    data: { userId: bob.id, postId: helloWorld.id },
  });
  await ensureNotification({
    userId: alice.id,
    type: "LIKE",
    actorId: bob.id,
    articleId: helloWorld.id,
  });
  stats.rowsCreated += 1;
} else {
  stats.skipped += 1;
  await ensureNotification({
    userId: alice.id,
    type: "LIKE",
    actorId: bob.id,
    articleId: helloWorld.id,
  });
}

// Followers hear about every published article exactly once.
const published = await prisma.post.findMany({
  where: { blogId: blog.id, status: "PUBLISHED", deletedAt: null },
  select: { id: true },
});
for (const post of published) {
  await ensureNotification({
    userId: bob.id,
    type: "ARTICLE",
    actorId: alice.id,
    articleId: post.id,
  });
}

console.log(
  `seed done — created: ${stats.rowsCreated} content/notification rows, ` +
    `${stats.usersCreated} users; already present: ${stats.skipped}`,
);
await prisma.$disconnect();
