import { Type } from "@sinclair/typebox";

import { ApiError } from "../../errors";
import {
  ArticleCardSchema,
  ArticleDetailSchema,
  AuthorProfileSchema,
  BlogDetailSchema,
  commonErrorResponses,
  CursorQuery,
  cursorPage,
} from "../../schemas/common";
import { HandleResponseSchema } from "../../schemas/me";
import * as publicService from "../../services/public";
import type { FastifyInstance } from "fastify";
import type { TypeBoxTypeProvider } from "@fastify/type-provider-typebox";

// Public, slug/handle-addressable reads. No session required.

export async function publicRoutes(server: FastifyInstance) {
  const app = server.withTypeProvider<TypeBoxTypeProvider>();
  app.get(
    "/api/v1/authors/:handle",
    {
      schema: {
        tags: ["public"],
        summary: "Public author profile",
        params: Type.Object({ handle: Type.String() }),
        response: { 200: Type.Ref(AuthorProfileSchema), ...commonErrorResponses },
      },
    },
    async (request) => {
      const profile = await publicService.getAuthorProfile(
        request.params.handle,
      );
      if (!profile) throw ApiError.notFound("Author not found.");
      return {
        id: profile.id,
        name: profile.name,
        handle: profile.handle,
        followerCount: profile._count.followers,
        blogs: profile.blogs.map((blog) => ({
          name: blog.name,
          slug: blog.slug,
          description: blog.description,
          publishedArticleCount: blog._count.posts,
        })),
      };
    },
  );

  app.get(
    "/api/v1/authors/:handle/articles",
    {
      schema: {
        tags: ["public"],
        summary: "Published articles by an author, newest first",
        params: Type.Object({ handle: Type.String() }),
        querystring: CursorQuery,
        response: { 200: cursorPage(Type.Ref(ArticleCardSchema)), ...commonErrorResponses },
      },
    },
    async (request) => {
      const page = await publicService.getAuthorArticles(
        request.params.handle,
        request.query.cursor,
      );
      if (!page) throw ApiError.notFound("Author not found.");
      return page;
    },
  );

  app.get(
    "/api/v1/blogs/:slug",
    {
      schema: {
        tags: ["public"],
        summary: "Public blog profile",
        params: Type.Object({ slug: Type.String() }),
        response: { 200: Type.Ref(BlogDetailSchema), ...commonErrorResponses },
      },
    },
    async (request) => {
      const blog = await publicService.getBlog(request.params.slug);
      if (!blog) throw ApiError.notFound("Blog not found.");
      return blog;
    },
  );

  app.get(
    "/api/v1/blogs/:slug/articles",
    {
      schema: {
        tags: ["public"],
        summary: "Published articles in a blog, newest first",
        params: Type.Object({ slug: Type.String() }),
        querystring: CursorQuery,
        response: { 200: cursorPage(Type.Ref(ArticleCardSchema)), ...commonErrorResponses },
      },
    },
    async (request) => {
      const page = await publicService.getBlogArticles(
        request.params.slug,
        request.query.cursor,
      );
      if (!page) throw ApiError.notFound("Blog not found.");
      return page;
    },
  );

  app.get(
    "/api/v1/blogs/:blogSlug/articles/:postSlug",
    {
      schema: {
        tags: ["public"],
        summary: "Published article detail",
        params: Type.Object({ blogSlug: Type.String(), postSlug: Type.String() }),
        response: { 200: Type.Ref(ArticleDetailSchema), ...commonErrorResponses },
      },
    },
    async (request) => {
      const article = await publicService.getArticle(
        request.params.blogSlug,
        request.params.postSlug,
      );
      if (!article) throw ApiError.notFound("Article not found.");
      return article;
    },
  );

  app.get(
    "/api/v1/handles/:handle",
    {
      schema: {
        tags: ["public"],
        summary:
          "Resolve a previously used handle to the account's current handle",
        params: Type.Object({ handle: Type.String() }),
        response: { 200: Type.Ref(HandleResponseSchema), ...commonErrorResponses },
      },
    },
    async (request) => {
      const resolved = await publicService.resolveHandle(
        request.params.handle,
      );
      if (!resolved) throw ApiError.notFound("Handle not found.");
      return resolved;
    },
  );

  app.get(
    "/api/v1/explore",
    {
      schema: {
        tags: ["public"],
        summary: "Recent published articles, newest first",
        querystring: CursorQuery,
        response: { 200: cursorPage(Type.Ref(ArticleCardSchema)), ...commonErrorResponses },
      },
    },
    async (request) => {
      return publicService.getExplore(request.query.cursor);
    },
  );
}
