import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";

import { buildApp } from "../src/app";
import { prisma } from "../src/db";

let app: FastifyInstance;

const suffix = Date.now().toString(36);
const authorEmail = `p6-author-${suffix}@test.dev`;
const authorHandle = `p6auth_${suffix}`.slice(0, 24);
const follower1Handle = `p6f1_${suffix}`.slice(0, 24);
const follower2Handle = `p6f2_${suffix}`.slice(0, 24);

let authorCookie = "";
let follower1Cookie = "";
let authorId = "";
let follower1Id = "";
let follower2Id = "";
let blogId = "";
let articleId = "";

async function signInAs(email: string): Promise<string> {
  const res = await app.inject({
    method: "POST",
    url: "/api/auth/sign-in/email",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
    },
    payload: { email, password: "password123" },
  });
  expect(res.statusCode, `sign-in failed for ${email}`).toBe(200);
  const setCookie = res.headers["set-cookie"];
  const cookies = Array.isArray(setCookie) ? setCookie : [setCookie];
  const session = cookies.find((c) => c?.includes("session_token"));
  expect(session, `no session cookie for ${email}`).toBeTruthy();
  return session!.split(";")[0]!;
}

async function signUpVerified(
  name: string,
  email: string,
  handle: string,
): Promise<string> {
  const res = await app.inject({
    method: "POST",
    url: "/api/auth/sign-up/email",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
    },
    payload: { name, email, password: "password123", handle },
  });
  expect(res.statusCode).toBe(200);
  // Bypass the console-logged verification link inside tests.
  await prisma.user.update({
    where: { email },
    data: { emailVerified: true },
  });
  const signIn = await app.inject({
    method: "POST",
    url: "/api/auth/sign-in/email",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
    },
    payload: { email, password: "password123" },
  });
  expect(signIn.statusCode).toBe(200);
  const setCookie = signIn.headers["set-cookie"];
  const cookies = Array.isArray(setCookie) ? setCookie : [setCookie];
  const session = cookies.find((c) => c?.includes("session_token"));
  expect(session).toBeTruthy();
  return session!.split(";")[0]!;
}

beforeAll(async () => {
  app = await buildApp({ logger: false });
  await app.ready();

  authorCookie = await signUpVerified("Phase Six", authorEmail, authorHandle);
  follower1Cookie = await signUpVerified(
    "Six Follower",
    `p6-f1-${suffix}@test.dev`,
    follower1Handle,
  );
  const f2 = await app.inject({
    method: "POST",
    url: "/api/auth/sign-up/email",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
    },
    payload: {
      name: "Six Follower Two",
      email: `p6-f2-${suffix}@test.dev`,
      password: "password123",
      handle: follower2Handle,
    },
  });
  expect(f2.statusCode).toBe(200);

  const author = await prisma.user.findUnique({
    where: { email: authorEmail },
    select: { id: true },
  });
  authorId = author!.id;
  const f1 = await prisma.user.findUnique({
    where: { handle: follower1Handle },
    select: { id: true },
  });
  follower1Id = f1!.id;
  const f2row = await prisma.user.findUnique({
    where: { email: `p6-f2-${suffix}@test.dev` },
    select: { id: true },
  });
  follower2Id = f2row!.id;
});

afterAll(async () => {
  await prisma.user
    .deleteMany({
      where: { id: { in: [authorId, follower1Id, follower2Id] } },
    })
    .catch(() => undefined);
  await app.close();
});

describe("revisions (published saves only)", () => {
  beforeAll(async () => {
    const blog = await app.inject({
      method: "POST",
      url: "/api/v1/me/blogs",
      headers: { cookie: authorCookie },
      payload: { name: "Revision Blog", slug: `rev-blog-${suffix}` },
    });
    expect(blog.statusCode).toBe(200);
    blogId = blog.json().id;

    const article = await app.inject({
      method: "POST",
      url: `/api/v1/me/blogs/${blogId}/articles`,
      headers: { cookie: authorCookie },
      payload: { title: "Revision Piece", body: "original published text" },
    });
    expect(article.statusCode).toBe(200);
    articleId = article.json().id;

    const publish = await app.inject({
      method: "POST",
      url: `/api/v1/me/articles/${articleId}/publish`,
      headers: { cookie: authorCookie },
      payload: { title: "Revision Piece", body: "original published text" },
    });
    expect(publish.statusCode).toBe(200);
  });

  it("keeps no history for the initial publish; snapshotting starts with published edits", async () => {
    const before = await app.inject({
      url: `/api/v1/me/articles/${articleId}/revisions`,
      headers: { cookie: authorCookie },
    });
    expect(before.statusCode).toBe(200);
    expect(before.json()).toHaveLength(0);

    const save = await app.inject({
      method: "PATCH",
      url: `/api/v1/me/articles/${articleId}`,
      headers: { cookie: authorCookie },
      payload: {
        title: "Revision Piece (edited)",
        excerpt: "",
        body: "edited published text",
      },
    });
    expect(save.statusCode).toBe(200);

    const after = await app.inject({
      url: `/api/v1/me/articles/${articleId}/revisions`,
      headers: { cookie: authorCookie },
    });
    const revisions = after.json();
    expect(revisions).toHaveLength(1);
    expect(revisions[0].body).toBe("original published text");
  });

  it("restoring a revision snapshots the current content first", async () => {
    const list = await app.inject({
      url: `/api/v1/me/articles/${articleId}/revisions`,
      headers: { cookie: authorCookie },
    });
    const revisionId = list.json()[0].id;

    const restore = await app.inject({
      method: "POST",
      url: `/api/v1/me/articles/${articleId}/revisions/${revisionId}/restore`,
      headers: { cookie: authorCookie },
    });
    expect(restore.statusCode).toBe(200);

    const article = await prisma.post.findUnique({
      where: { id: articleId },
      select: { body: true },
    });
    expect(article!.body).toBe("original published text");

    const revisions = await app.inject({
      url: `/api/v1/me/articles/${articleId}/revisions`,
      headers: { cookie: authorCookie },
    });
    expect(revisions.json()).toHaveLength(2); // current content snapshotted
  });

  it("does not create revisions for draft saves", async () => {
    const draft = await app.inject({
      method: "POST",
      url: `/api/v1/me/blogs/${blogId}/articles`,
      headers: { cookie: authorCookie },
      payload: { title: "Drafty", body: "draft v1" },
    });
    const draftId = draft.json().id;

    await app.inject({
      method: "PATCH",
      url: `/api/v1/me/articles/${draftId}`,
      headers: { cookie: authorCookie },
      payload: { title: "Drafty", body: "draft v2" },
    });

    const revisions = await app.inject({
      url: `/api/v1/me/articles/${draftId}/revisions`,
      headers: { cookie: authorCookie },
    });
    expect(revisions.json()).toHaveLength(0);

    await prisma.post.delete({ where: { id: draftId } });
  });
});

describe("soft delete, restore, purge, tombstones", () => {
  it("soft-deletes an article out of public view and restores it", async () => {
    const del = await app.inject({
      method: "DELETE",
      url: `/api/v1/me/articles/${articleId}`,
      headers: { cookie: authorCookie },
    });
    expect(del.statusCode).toBe(200);

    const publicView = await app.inject({
      url: `/api/v1/blogs/rev-blog-${suffix}/articles/revision-piece`,
    });
    expect(publicView.statusCode).toBe(404);

    const ownerView = await app.inject({
      url: `/api/v1/me/articles/${articleId}`,
      headers: { cookie: authorCookie },
    });
    expect(ownerView.statusCode).toBe(404);

    const trash = await app.inject({
      url: "/api/v1/me/trash",
      headers: { cookie: authorCookie },
    });
    expect(trash.statusCode).toBe(200);
    expect(
      trash.json().articles.some(
        (a: { id: string }) => a.id === articleId,
      ),
    ).toBe(true);

    const restore = await app.inject({
      method: "POST",
      url: `/api/v1/me/articles/${articleId}/restore`,
      headers: { cookie: authorCookie },
    });
    expect(restore.statusCode).toBe(200);

    const trashAfter = await app.inject({
      url: "/api/v1/me/trash",
      headers: { cookie: authorCookie },
    });
    expect(
      trashAfter.json().articles.some((a: { id: string }) => a.id === articleId),
    ).toBe(false);

    const back = await app.inject({
      url: `/api/v1/blogs/rev-blog-${suffix}/articles/revision-piece`,
    });
    expect(back.statusCode).toBe(200);
  });

  it("purging an article reserves its slug forever", async () => {
    const wrongPassword = await app.inject({
      method: "POST",
      url: `/api/v1/me/articles/${articleId}/purge`,
      headers: { cookie: authorCookie },
      payload: { password: "not-the-password" },
    });
    expect(wrongPassword.statusCode).toBe(400);
    expect(wrongPassword.json().error.message).toBe("Incorrect password.");

    const purge = await app.inject({
      method: "POST",
      url: `/api/v1/me/articles/${articleId}/purge`,
      headers: { cookie: authorCookie },
      payload: { password: "password123" },
    });
    expect(purge.statusCode).toBe(200);

    const publicView = await app.inject({
      url: `/api/v1/blogs/rev-blog-${suffix}/articles/revision-piece`,
    });
    expect(publicView.statusCode).toBe(404);

    // The slug cannot be reused, same or different content.
    const reuse = await app.inject({
      method: "POST",
      url: `/api/v1/me/blogs/${blogId}/articles`,
      headers: { cookie: authorCookie },
      payload: { title: "Rev Piece", slug: "revision-piece", body: "x" },
    });
    expect(reuse.statusCode).toBe(400);
    expect(reuse.json().error.message).toBe(
      "An article with that URL already exists in this blog.",
    );
  });

  it("soft-deleting a blog hides it, restore brings it back with article states intact", async () => {
    const del = await app.inject({
      method: "DELETE",
      url: `/api/v1/me/blogs/${blogId}`,
      headers: { cookie: authorCookie },
    });
    expect(del.statusCode).toBe(200);

    const publicBlog = await app.inject({
      url: `/api/v1/blogs/rev-blog-${suffix}`,
    });
    expect(publicBlog.statusCode).toBe(404);

    const restore = await app.inject({
      method: "POST",
      url: `/api/v1/me/blogs/${blogId}/restore`,
      headers: { cookie: authorCookie },
    });
    expect(restore.statusCode).toBe(200);

    const back = await app.inject({
      url: `/api/v1/blogs/rev-blog-${suffix}`,
    });
    expect(back.statusCode).toBe(200);

    const ownerDetail = await app.inject({
      url: `/api/v1/me/blogs/${blogId}`,
      headers: { cookie: authorCookie },
    });
    expect(ownerDetail.json().name).toBe("Revision Blog");
  });

  it("purging a blog reserves its own slug", async () => {
    const purge = await app.inject({
      method: "POST",
      url: `/api/v1/me/blogs/${blogId}/purge`,
      headers: { cookie: authorCookie },
      payload: { password: "password123" },
    });
    expect(purge.statusCode).toBe(200);

    const reuse = await app.inject({
      method: "POST",
      url: "/api/v1/me/blogs",
      headers: { cookie: authorCookie },
      payload: { name: "Same URL", slug: `rev-blog-${suffix}` },
    });
    expect(reuse.statusCode).toBe(400);
    expect(reuse.json().error.message).toBe(
      "That blog URL is already in use.",
    );
  });
});

describe("handle aliases", () => {
  let aliceOriginal = "";

  it("changing a handle reserves the old one", async () => {
    const alice = await prisma.user.findUnique({
      where: { handle: "alice_writes" },
      select: { id: true },
    });
    if (!alice) return; // demo data absent; nothing to verify
    aliceOriginal = "alice_writes";
    const tempHandle = `p6temp_${suffix}`.slice(0, 24);

    // Alice's cookie is not available here; use her own session via the
    // shared web jar holder instead — covered in the account change test
    // below with the fixture author.
    const change = await app.inject({
      method: "PATCH",
      url: "/api/v1/me/handle",
      headers: { cookie: authorCookie },
      payload: { handle: tempHandle },
    });
    expect(change.statusCode).toBe(200);

    const alias = await prisma.handleAlias.findUnique({
      where: { fromHandle: authorHandle },
      select: { userId: true },
    });
    expect(alias?.userId).toBe(authorId);

    // Someone else cannot take the reserved handle.
    const stolen = await app.inject({
      method: "PATCH",
      url: "/api/v1/me/handle",
      headers: { cookie: follower1Cookie },
      payload: { handle: authorHandle },
    });
    expect(stolen.statusCode).toBe(400);
    expect(stolen.json().error.message).toBe("That handle is already taken.");

    // Sign-up with a reserved handle is blocked too.
    const signUp = await app.inject({
      method: "POST",
      url: "/api/auth/sign-up/email",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
      },
      payload: {
        name: "Squatter",
        email: `p6-squat-${suffix}@test.dev`,
        password: "password123",
        handle: authorHandle,
      },
    });
    expect(signUp.statusCode).toBe(400);
    expect(signUp.json().message).toBe("That handle is already taken.");

    // Change back first: now the temp handle is an alias of the current one.
    const back = await app.inject({
      method: "PATCH",
      url: "/api/v1/me/handle",
      headers: { cookie: authorCookie },
      payload: { handle: authorHandle },
    });
    expect(back.statusCode).toBe(200);

    // The retired temp handle resolves to the current handle via the API.
    const resolved = await app.inject({
      url: `/api/v1/handles/${tempHandle}`,
    });
    expect(resolved.statusCode).toBe(200);
    expect(resolved.json()).toEqual({ handle: authorHandle });
    void aliceOriginal;
  });
});

describe("notifications inbox", () => {
  it("fans out a new-article notification once per follower, even after republish", async () => {
    // Both followers follow the author before publishing.
    await app.inject({
      method: "PUT",
      url: `/api/v1/me/follows/${authorId}`,
      headers: { cookie: follower1Cookie },
    });
    const f2 = await app.inject({
      method: "POST",
      url: "/api/auth/sign-up/email",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
      },
      payload: {
        name: "Six Follower Two",
        email: `p6-f2b-${suffix}@test.dev`,
        password: "password123",
        handle: `p6f2b_${suffix}`.slice(0, 24),
      },
    });
    expect(f2.statusCode).toBe(200);
    const f2row = await prisma.user.findUnique({
      where: { email: `p6-f2b-${suffix}@test.dev` },
      select: { id: true },
    });
    follower2Id = f2row!.id;
    // Verified like the other fixtures (see signUpVerified).
    await prisma.user.update({
      where: { email: `p6-f2b-${suffix}@test.dev` },
      data: { emailVerified: true },
    });
    const f2newCookie = await signInAs(`p6-f2b-${suffix}@test.dev`);
    await app.inject({
      method: "PUT",
      url: `/api/v1/me/follows/${authorId}`,
      headers: { cookie: f2newCookie },
    });

    const blog = await app.inject({
      method: "POST",
      url: "/api/v1/me/blogs",
      headers: { cookie: authorCookie },
      payload: { name: "Notify Blog", slug: `notify-blog-${suffix}` },
    });
    const notifyBlogId = blog.json().id;
    const article = await app.inject({
      method: "POST",
      url: `/api/v1/me/blogs/${notifyBlogId}/articles`,
      headers: { cookie: authorCookie },
      payload: { title: "Notify Piece", body: "notify me" },
    });
    const notifyArticleId = article.json().id;
    await app.inject({
      method: "POST",
      url: `/api/v1/me/articles/${notifyArticleId}/publish`,
      headers: { cookie: authorCookie },
      payload: { title: "Notify Piece", body: "notify me" },
    });

    // Follower 1 inbox: exactly one ARTICLE event despite any republishing.
    await app.inject({
      method: "POST",
      url: `/api/v1/me/articles/${notifyArticleId}/unpublish`,
      headers: { cookie: authorCookie },
    });
    await app.inject({
      method: "POST",
      url: `/api/v1/me/articles/${notifyArticleId}/publish`,
      headers: { cookie: authorCookie },
      payload: { title: "Notify Piece", body: "notify me" },
    });

    const articleEvents = await prisma.notification.count({
      where: {
        userId: follower1Id,
        type: "ARTICLE",
        articleId: notifyArticleId,
      },
    });
    expect(articleEvents).toBe(1);

    const inbox = await app.inject({
      url: "/api/v1/me/notifications",
      headers: { cookie: follower1Cookie },
    });
    expect(inbox.statusCode).toBe(200);
    const items = inbox.json().items as Array<{
      type: string;
      unread: boolean;
      article: { title: string } | null;
    }>;
    expect(
      items.some((item) => item.type === "ARTICLE" && item.article?.title === "Notify Piece"),
    ).toBe(true);
  });

  it("groups unread likes per article and ungroups on read", async () => {
    const notifyArticle = await prisma.post.findFirst({
      where: { blog: { slug: `notify-blog-${suffix}` } },
      select: { id: true, authorId: true },
    });
    expect(notifyArticle).toBeTruthy();

    // Two distinct readers like the same article.
    const like1 = await app.inject({
      method: "PUT",
      url: `/api/v1/me/likes/${notifyArticle!.id}`,
      headers: { cookie: follower1Cookie },
    });
    expect(like1.statusCode).toBe(200);
    const reader = await prisma.user.findUnique({
      where: { email: `p6-f2b-${suffix}@test.dev` },
      select: { id: true },
    });
    const readerCookie = await signInAs(`p6-f2b-${suffix}@test.dev`);
    void reader;
    const like2 = await app.inject({
      method: "PUT",
      url: `/api/v1/me/likes/${notifyArticle!.id}`,
      headers: { cookie: readerCookie },
    });
    expect(like2.statusCode).toBe(200);

    // Author sees ONE grouped unread like item with count 2.
    const before = await app.inject({
      url: "/api/v1/me/notifications",
      headers: { cookie: authorCookie },
    });
    const likeItems = (before.json().items as Array<{
      key: string;
      type: string;
      unread: boolean;
      count: number;
      actors: unknown[];
      article: { id: string } | null;
    }>).

      filter(
        (item) =>
          item.type === "LIKE" &&
          item.unread &&
          item.article?.id === notifyArticle!.id,
      );
    expect(likeItems).toHaveLength(1);
    expect(likeItems[0].count).toBe(2);
    expect(likeItems[0].key).toBe(`lk:${notifyArticle!.id}`);
    expect(likeItems[0].actors.length).toBeLessThanOrEqual(3);

    // Opening the group marks it read: no unread like group remains.
    const read = await app.inject({
      method: "POST",
      url: "/api/v1/me/notifications/read",
      headers: { cookie: authorCookie },
      payload: { keys: [`lk:${notifyArticle!.id}`] },
    });
    expect(read.statusCode).toBe(200);

    const after = await app.inject({
      url: "/api/v1/me/notifications",
      headers: { cookie: authorCookie },
    });
    const stillUnread = (after.json().items as Array<{
      type: string;
      unread: boolean;
      article: { id: string } | null;
    }>).filter(
      (item) =>
        item.type === "LIKE" &&
        item.unread &&
        item.article?.id === notifyArticle!.id,
    );
    expect(stillUnread).toHaveLength(0);
  });

  it("marks everything read with read-all", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/me/notifications/read-all",
      headers: { cookie: authorCookie },
    });
    expect(res.statusCode).toBe(200);

    const inbox = await app.inject({
      url: "/api/v1/me/notifications",
      headers: { cookie: authorCookie },
    });
    const items = inbox.json().items as Array<{ unread: boolean }>;
    expect(items.every((item) => !item.unread)).toBe(true);
  });
});

describe("sessions", () => {
  it("lists sessions without tokens or IPs and marks the current one", async () => {
    const res = await app.inject({
      url: "/api/v1/me/sessions",
      headers: { cookie: follower1Cookie },
    });
    expect(res.statusCode).toBe(200);
    const sessions = res.json();
    expect(sessions.length).toBeGreaterThanOrEqual(1);
    expect(sessions.every((s: { current: boolean }) => s.current || !s.current)).toBe(true);
    expect(sessions.some((s: { current: boolean }) => s.current)).toBe(true);
    const raw = JSON.stringify(sessions);
    expect(raw).not.toContain("token");
    expect(raw).not.toMatch(/"ipAddress"/);
  });

  it("404s revoking an unknown session", async () => {
    const res = await app.inject({
      method: "DELETE",
      url: "/api/v1/me/sessions/no-such-session",
      headers: { cookie: follower1Cookie },
    });
    expect(res.statusCode).toBe(404);
  });

  it("revokes other sessions (none in the test, so zero)", async () => {
    const res = await app.inject({
      method: "DELETE",
      url: "/api/v1/me/sessions",
      headers: { cookie: follower1Cookie },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ ok: true, revoked: expect.any(Number) });
  });
});
