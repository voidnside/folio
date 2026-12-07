import { Type } from "@sinclair/typebox";

// Owner/me DTOs and request bodies. Bodies keep fields optional at the
// schema level; services enforce required fields with the web app's exact
// messages ("Name is required.", "Title is required.", ...).

export const StatusSchema = Type.Union([
  Type.Literal("DRAFT"),
  Type.Literal("PUBLISHED"),
]);

const MaybeString = Type.Union([Type.String(), Type.Null()]);

export const OwnerBlogSummarySchema = Type.Object({
  id: Type.String(),
  name: Type.String(),
  slug: Type.String(),
  description: MaybeString,
  articleCount: Type.Integer(),
});

export const OwnerArticleSummarySchema = Type.Object({
  id: Type.String(),
  title: Type.String(),
  slug: Type.String(),
  status: StatusSchema,
  publishedAt: MaybeString,
  updatedAt: Type.String(),
});

export const OwnerBlogDetailSchema = Type.Object({
  id: Type.String(),
  name: Type.String(),
  slug: Type.String(),
  description: MaybeString,
  articles: Type.Array(OwnerArticleSummarySchema),
});

export const OwnerArticleSchema = Type.Object({
  id: Type.String(),
  blogId: Type.String(),
  title: Type.String(),
  slug: Type.String(),
  excerpt: MaybeString,
  body: Type.String(),
  status: StatusSchema,
  publishedAt: MaybeString,
  updatedAt: Type.String(),
  blog: Type.Object({
    id: Type.String(),
    name: Type.String(),
    slug: Type.String(),
  }),
});

export const BlogCreateResponseSchema = Type.Object({
  id: Type.String(),
  name: Type.String(),
  slug: Type.String(),
  description: MaybeString,
});

export const ArticleCreateResponseSchema = Type.Object({
  id: Type.String(),
  blogId: Type.String(),
  slug: Type.String(),
});

export const OkResponseSchema = Type.Object({ ok: Type.Boolean() });

export const StatusResponseSchema = Type.Object({
  ok: Type.Boolean(),
  status: StatusSchema,
});

export const FollowingResponseSchema = Type.Object({
  following: Type.Boolean(),
});

export const LikedResponseSchema = Type.Object({
  liked: Type.Boolean(),
});

export const RelationshipsResponseSchema = Type.Object({
  followingAuthorIds: Type.Array(Type.String()),
  likedArticleIds: Type.Array(Type.String()),
});

export const HandleResponseSchema = Type.Object({
  handle: Type.String(),
});

export const BlogCreateBodySchema = Type.Object({
  name: Type.Optional(Type.String()),
  slug: Type.Optional(Type.String()),
  description: Type.Optional(Type.String()),
});

export const BlogUpdateBodySchema = Type.Object({
  name: Type.Optional(Type.String()),
  description: Type.Optional(Type.String()),
});

export const ArticleBodySchema = Type.Object({
  title: Type.Optional(Type.String()),
  slug: Type.Optional(Type.String()),
  excerpt: Type.Optional(Type.String()),
  body: Type.Optional(Type.String()),
});

export const HandleBodySchema = Type.Object({
  handle: Type.String(),
});

export const RelationshipsQuerySchema = Type.Object({
  authorIds: Type.Optional(
    Type.String({ description: "Comma-separated author ids" }),
  ),
  postIds: Type.Optional(
    Type.String({ description: "Comma-separated article ids" }),
  ),
});
