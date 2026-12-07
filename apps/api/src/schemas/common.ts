import { Type, type Static, type TSchema } from "@sinclair/typebox";

// Shared response shapes (code-first: these schemas generate the OpenAPI
// contract and, from it, the client types in packages/api-client).

export const ErrorSchema = Type.Object(
  {
    error: Type.Object({
      code: Type.String(),
      message: Type.String(),
      fieldErrors: Type.Optional(
        Type.Record(Type.String(), Type.Array(Type.String())),
      ),
    }),
  },
  { description: "Error response shape" },
);

export type ErrorShape = Static<typeof ErrorSchema>;

export function cursorPage<T extends TSchema>(items: T) {
  return Type.Object(
    {
      items: Type.Array(items),
      nextCursor: Type.Union([Type.String(), Type.Null()], {
        description: "Opaque cursor for the next page, or null when exhausted",
      }),
    },
    { description: "Cursor page (fixed size of 20)" },
  );
}

export const CursorQuery = Type.Object({
  cursor: Type.Optional(Type.String()),
});

export const commonErrorResponses = {
  400: ErrorSchema,
  401: ErrorSchema,
  404: ErrorSchema,
  500: ErrorSchema,
};

// DTO schemas -------------------------------------------------------------

export const AuthorRefSchema = Type.Object({
  id: Type.String(),
  name: Type.String(),
  handle: Type.String(),
});

export const BlogRefSchema = Type.Object({
  name: Type.String(),
  slug: Type.String(),
});

export const ArticleCardSchema = Type.Object({
  id: Type.String(),
  title: Type.String(),
  slug: Type.String(),
  excerpt: Type.Union([Type.String(), Type.Null()]),
  publishedAt: Type.Union([Type.String(), Type.Null()], {
    description: "ISO-8601 publication time (null only for data anomalies)",
  }),
  updatedAt: Type.String({ description: "ISO-8601 last update time" }),
  author: AuthorRefSchema,
  blog: BlogRefSchema,
  likeCount: Type.Integer(),
});

export const AuthorProfileSchema = Type.Object({
  id: Type.String(),
  name: Type.String(),
  handle: Type.String(),
  followerCount: Type.Integer(),
  blogs: Type.Array(
    Type.Object({
      name: Type.String(),
      slug: Type.String(),
      description: Type.Union([Type.String(), Type.Null()]),
      publishedArticleCount: Type.Integer(),
    }),
  ),
});

export const BlogDetailSchema = Type.Object({
  id: Type.String(),
  name: Type.String(),
  slug: Type.String(),
  description: Type.Union([Type.String(), Type.Null()]),
  owner: AuthorRefSchema,
});

export const ArticleDetailSchema = Type.Composite([
  ArticleCardSchema,
  Type.Object({ bodyMarkdown: Type.String() }),
]);
