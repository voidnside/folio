import { Type } from "@sinclair/typebox";
import type { FastifyInstance } from "fastify";
import type { TypeBoxTypeProvider } from "@fastify/type-provider-typebox";

import { requireSession } from "../../hooks/session";
import { commonErrorResponses } from "../../schemas/common";
import {
  ArticleBodySchema,
  ArticleCreateResponseSchema,
  BlogCreateBodySchema,
  BlogCreateResponseSchema,
  BlogUpdateBodySchema,
  OwnerArticleSchema,
  OwnerBlogDetailSchema,
  OwnerBlogSummarySchema,
  OkResponseSchema,
  RevisionItemSchema,
  PurgeBodySchema,
  TrashSchema,
  StatusResponseSchema,
} from "../../schemas/me";
import * as owner from "../../services/owner";

// Owner operations under /api/v1/me. Every handler authorizes through the
// session and scopes the query to the owner — no client-supplied ownership.

export async function ownerRoutes(server: FastifyInstance) {
  const app = server.withTypeProvider<TypeBoxTypeProvider>();

  app.get(
    "/api/v1/me/blogs",
    {
      schema: {
        tags: ["owner"],
        summary: "Blogs owned by the signed-in user",
        response: {
          200: Type.Array(Type.Ref(OwnerBlogSummarySchema)),
          ...commonErrorResponses,
        },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.listBlogs(session.user.id);
    },
  );

  app.post(
    "/api/v1/me/blogs",
    {
      schema: {
        tags: ["owner"],
        summary: "Create a blog (slug set once, never changed)",
        body: BlogCreateBodySchema,
        response: {
          200: Type.Ref(BlogCreateResponseSchema),
          ...commonErrorResponses,
        },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.createBlog(session.user.id, request.body);
    },
  );

  app.get(
    "/api/v1/me/blogs/:blogId",
    {
      schema: {
        tags: ["owner"],
        summary: "Owned blog with its articles (dashboard view)",
        params: Type.Object({ blogId: Type.String() }),
        response: {
          200: Type.Ref(OwnerBlogDetailSchema),
          ...commonErrorResponses,
        },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.getOwnedBlog(request.params.blogId, session.user.id);
    },
  );

  app.patch(
    "/api/v1/me/blogs/:blogId",
    {
      schema: {
        tags: ["owner"],
        summary: "Update blog name/description (slug immutable)",
        params: Type.Object({ blogId: Type.String() }),
        body: BlogUpdateBodySchema,
        response: { 200: Type.Ref(OkResponseSchema), ...commonErrorResponses },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.updateBlog(request.params.blogId, session.user.id, request.body);
    },
  );

  app.post(
    "/api/v1/me/blogs/:blogId/articles",
    {
      schema: {
        tags: ["owner"],
        summary: "Create a draft article (slug set once)",
        params: Type.Object({ blogId: Type.String() }),
        body: ArticleBodySchema,
        response: {
          200: Type.Ref(ArticleCreateResponseSchema),
          ...commonErrorResponses,
        },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.createArticle(
        request.params.blogId,
        session.user.id,
        request.body,
      );
    },
  );

  app.get(
    "/api/v1/me/articles/:articleId",
    {
      schema: {
        tags: ["owner"],
        summary: "Article editor state (owner)",
        params: Type.Object({ articleId: Type.String() }),
        response: { 200: Type.Ref(OwnerArticleSchema), ...commonErrorResponses },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.getOwnedArticle(request.params.articleId, session.user.id);
    },
  );

  app.patch(
    "/api/v1/me/articles/:articleId",
    {
      schema: {
        tags: ["owner"],
        summary:
          "Save article content; published edits take effect immediately",
        params: Type.Object({ articleId: Type.String() }),
        body: ArticleBodySchema,
        response: { 200: Type.Ref(OkResponseSchema), ...commonErrorResponses },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.saveArticle(
        request.params.articleId,
        session.user.id,
        request.body,
      );
    },
  );

  app.post(
    "/api/v1/me/articles/:articleId/publish",
    {
      schema: {
        tags: ["owner"],
        summary:
          "Publish (saves provided fields first; empty excerpt falls back to the body)",
        params: Type.Object({ articleId: Type.String() }),
        body: ArticleBodySchema,
        response: { 200: Type.Ref(StatusResponseSchema), ...commonErrorResponses },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.publishArticle(
        request.params.articleId,
        session.user.id,
        request.body,
      );
    },
  );

  app.post(
    "/api/v1/me/articles/:articleId/unpublish",
    {
      schema: {
        tags: ["owner"],
        summary:
          "Return to draft; republishing later sets a new publication date",
        params: Type.Object({ articleId: Type.String() }),
        response: { 200: Type.Ref(StatusResponseSchema), ...commonErrorResponses },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.unpublishArticle(request.params.articleId, session.user.id);
    },
  );

  app.delete(
    "/api/v1/me/articles/:articleId",
    {
      schema: {
        tags: ["owner"],
        summary: "Soft-delete an article (hidden publicly, restorable)",
        params: Type.Object({ articleId: Type.String() }),
        response: { 200: OkResponseSchema, ...commonErrorResponses },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.softDeleteArticle(request.params.articleId, session.user.id);
    },
  );

  app.post(
    "/api/v1/me/articles/:articleId/restore",
    {
      schema: {
        tags: ["owner"],
        summary: "Restore a soft-deleted article to its prior state",
        params: Type.Object({ articleId: Type.String() }),
        response: { 200: OkResponseSchema, ...commonErrorResponses },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.restoreArticle(request.params.articleId, session.user.id);
    },
  );

  app.post(
    "/api/v1/me/articles/:articleId/purge",
    {
      schema: {
        tags: ["owner"],
        summary:
          "Permanently delete an article; its slug becomes an unusable tombstone (password re-auth required)",
        params: Type.Object({ articleId: Type.String() }),
        body: PurgeBodySchema,
        response: { 200: OkResponseSchema, ...commonErrorResponses },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.purgeArticle(
        request.params.articleId,
        session.user.id,
        request.body.password,
      );
    },
  );

  app.delete(
    "/api/v1/me/blogs/:blogId",
    {
      schema: {
        tags: ["owner"],
        summary: "Soft-delete a blog (its articles return with it on restore)",
        params: Type.Object({ blogId: Type.String() }),
        response: { 200: OkResponseSchema, ...commonErrorResponses },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.softDeleteBlog(request.params.blogId, session.user.id);
    },
  );

  app.post(
    "/api/v1/me/blogs/:blogId/restore",
    {
      schema: {
        tags: ["owner"],
        summary: "Restore a blog with each article's prior state",
        params: Type.Object({ blogId: Type.String() }),
        response: { 200: OkResponseSchema, ...commonErrorResponses },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.restoreBlog(request.params.blogId, session.user.id);
    },
  );

  app.post(
    "/api/v1/me/blogs/:blogId/purge",
    {
      schema: {
        tags: ["owner"],
        summary:
          "Permanently delete a blog and its articles; slugs become tombstones (password re-auth required)",
        params: Type.Object({ blogId: Type.String() }),
        body: PurgeBodySchema,
        response: { 200: OkResponseSchema, ...commonErrorResponses },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.purgeBlog(
        request.params.blogId,
        session.user.id,
        request.body.password,
      );
    },
  );

  app.get(
    "/api/v1/me/articles/:articleId/revisions",
    {
      schema: {
        tags: ["owner"],
        summary: "Private revision history (published saves only)",
        params: Type.Object({ articleId: Type.String() }),
        response: {
          200: Type.Array(Type.Ref(RevisionItemSchema)),
          ...commonErrorResponses,
        },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.listRevisions(request.params.articleId, session.user.id);
    },
  );

  app.post(
    "/api/v1/me/articles/:articleId/revisions/:revisionId/restore",
    {
      schema: {
        tags: ["owner"],
        summary:
          "Apply a revision (current content is snapshotted first)",
        params: Type.Object({
          articleId: Type.String(),
          revisionId: Type.String(),
        }),
        response: { 200: OkResponseSchema, ...commonErrorResponses },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.restoreRevision(
        request.params.articleId,
        request.params.revisionId,
        session.user.id,
      );
    },
  );

  app.get(
    "/api/v1/me/trash",
    {
      schema: {
        tags: ["owner"],
        summary: "Everything this account has soft-deleted (restore/purge from here)",
        response: { 200: Type.Ref(TrashSchema), ...commonErrorResponses },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.listTrash(session.user.id);
    },
  );
}
