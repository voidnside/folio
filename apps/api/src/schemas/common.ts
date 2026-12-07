import { Type, type Static, type TSchema } from "@sinclair/typebox";

// Shared response shapes (code-first: these schemas generate the OpenAPI
// components, and from them the client types in packages/api-client).
// Each shared schema carries an $id and is registered once via addSchema;
// route schemas reference it with Type.Ref.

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
  {
    $id: "Error",
    description: "Error response shape",
  },
);

export const ArticleCardSchema = Type.Object(
  {
    id: Type.String(),
    title: Type.String(),
    slug: Type.String(),
    excerpt: Type.Union([Type.String(), Type.Null()]),
    publishedAt: Type.Union([Type.String(), Type.Null()], {
      description: "ISO-8601 publication time (null only for data anomalies)",
    }),
    updatedAt: Type.String({ description: "ISO-8601 last update time" }),
    author: Type.Object({
      id: Type.String(),
      name: Type.String(),
      handle: Type.String(),
    }),
    blog: Type.Object({
      name: Type.String(),
      slug: Type.String(),
    }),
    likeCount: Type.Integer(),
  },
  { $id: "ArticleCard" },
);

export const AuthorProfileSchema = Type.Object(
  {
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
  },
  { $id: "AuthorProfile" },
);

export const BlogDetailSchema = Type.Object(
  {
    id: Type.String(),
    name: Type.String(),
    slug: Type.String(),
    description: Type.Union([Type.String(), Type.Null()]),
    owner: Type.Object({
      id: Type.String(),
      name: Type.String(),
      handle: Type.String(),
    }),
  },
  { $id: "BlogDetail" },
);

export const ArticleDetailSchema = Type.Object(
  {
    id: Type.String(),
    title: Type.String(),
    slug: Type.String(),
    excerpt: Type.Union([Type.String(), Type.Null()]),
    publishedAt: Type.Union([Type.String(), Type.Null()]),
    updatedAt: Type.String(),
    author: Type.Object({
      id: Type.String(),
      name: Type.String(),
      handle: Type.String(),
    }),
    blog: Type.Object({
      name: Type.String(),
      slug: Type.String(),
    }),
    likeCount: Type.Integer(),
    bodyMarkdown: Type.String(),
  },
  { $id: "ArticleDetail" },
);

// Registered once in app.ts; route schemas reference these with Type.Ref.
export const commonSchemas = [
  ErrorSchema,
  ArticleCardSchema,
  AuthorProfileSchema,
  BlogDetailSchema,
  ArticleDetailSchema,
];

export type ErrorShape = Static<typeof ErrorSchema>;

export function cursorPage(items: TSchema) {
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
  400: Type.Ref(ErrorSchema),
  401: Type.Ref(ErrorSchema),
  404: Type.Ref(ErrorSchema),
  500: Type.Ref(ErrorSchema),
};
