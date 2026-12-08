import { Type } from "@sinclair/typebox";

// Owner/me DTOs and request bodies. Bodies keep fields optional at the
// schema level; services enforce required fields with the web app's exact
// messages ("Name is required.", "Title is required.", ...).
// Shared shapes carry an $id and are registered once (see meSchemas).

export const StatusSchema = Type.Union([
  Type.Literal("DRAFT"),
  Type.Literal("PUBLISHED"),
]);

const MaybeString = Type.Union([Type.String(), Type.Null()]);

export const OwnerBlogSummarySchema = Type.Object(
  {
    id: Type.String(),
    name: Type.String(),
    slug: Type.String(),
    description: MaybeString,
    articleCount: Type.Integer(),
  },
  { $id: "OwnerBlogSummary" },
);

export const OwnerArticleSummarySchema = Type.Object({
  id: Type.String(),
  title: Type.String(),
  slug: Type.String(),
  status: StatusSchema,
  publishedAt: MaybeString,
  updatedAt: Type.String(),
});

export const OwnerBlogDetailSchema = Type.Object(
  {
    id: Type.String(),
    name: Type.String(),
    slug: Type.String(),
    description: MaybeString,
    articles: Type.Array(OwnerArticleSummarySchema),
  },
  { $id: "OwnerBlogDetail" },
);

export const OwnerArticleSchema = Type.Object(
  {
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
  },
  { $id: "OwnerArticle" },
);

export const BlogCreateResponseSchema = Type.Object(
  {
    id: Type.String(),
    name: Type.String(),
    slug: Type.String(),
    description: MaybeString,
  },
  { $id: "BlogCreateResponse" },
);

export const ArticleCreateResponseSchema = Type.Object(
  {
    id: Type.String(),
    blogId: Type.String(),
    slug: Type.String(),
  },
  { $id: "ArticleCreateResponse" },
);

export const OkResponseSchema = Type.Object(
  { ok: Type.Boolean() },
  { $id: "OkResponse" },
);

export const StatusResponseSchema = Type.Object(
  { ok: Type.Boolean(), status: StatusSchema },
  { $id: "StatusResponse" },
);

export const FollowingResponseSchema = Type.Object(
  { following: Type.Boolean() },
  { $id: "FollowingResponse" },
);

export const LikedResponseSchema = Type.Object(
  { liked: Type.Boolean() },
  { $id: "LikedResponse" },
);

export const RelationshipsResponseSchema = Type.Object(
  {
    followingAuthorIds: Type.Array(Type.String()),
    likedArticleIds: Type.Array(Type.String()),
  },
  { $id: "RelationshipsResponse" },
);

export const HandleResponseSchema = Type.Object(
  { handle: Type.String() },
  { $id: "HandleResponse" },
);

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



// --- Phase 6 additions -----------------------------------------------------

export const NotificationTypeSchema = Type.Union([
  Type.Literal("FOLLOW"),
  Type.Literal("LIKE"),
  Type.Literal("ARTICLE"),
]);

export const InboxItemSchema = Type.Object(
  {
    key: Type.String({
      description: "Opaque item key: `ev:{eventId}` or `lk:{articleId}`",
    }),
    type: NotificationTypeSchema,
    unread: Type.Boolean(),
    createdAt: Type.String({ description: "ISO-8601" }),
    count: Type.Integer({
      description: "1 for single events; like count for grouped likes",
    }),
    actors: Type.Array(
      Type.Object({
        id: Type.String(),
        name: Type.String(),
        handle: Type.String(),
      }),
      { description: "Latest actors, bounded to 3 for grouped likes" },
    ),
    article: Type.Union([
      Type.Object({
        id: Type.String(),
        title: Type.String(),
        slug: Type.String(),
        blogSlug: Type.String(),
      }),
      Type.Null(),
    ]),
  },
  { $id: "InboxItem" },
);

export const ReadBodySchema = Type.Object({
  keys: Type.Array(Type.String(), { minItems: 1 }),
});

export const SessionItemSchema = Type.Object(
  {
    id: Type.String(),
    createdAt: Type.String({ description: "ISO-8601" }),
    expiresAt: Type.String({ description: "ISO-8601" }),
    userAgent: Type.Union([Type.String(), Type.Null()]),
    current: Type.Boolean(),
  },
  { $id: "SessionItem" },
);

export const RevokedResponseSchema = Type.Object(
  { ok: Type.Boolean(), revoked: Type.Integer() },
  { $id: "RevokedResponse" },
);

export const RevisionItemSchema = Type.Object(
  {
    id: Type.String(),
    title: Type.String(),
    excerpt: Type.Union([Type.String(), Type.Null()]),
    body: Type.String(),
    createdAt: Type.String({ description: "ISO-8601" }),
  },
  { $id: "RevisionItem" },
);



export const PurgeBodySchema = Type.Object({
  password: Type.String({ description: "Re-authentication (settled rule)" }),
});

export const TrashSchema = Type.Object(
  {
    blogs: Type.Array(
      Type.Object({
        id: Type.String(),
        name: Type.String(),
        slug: Type.String(),
        deletedAt: Type.Union([Type.String(), Type.Null()]),
      }),
    ),
    articles: Type.Array(
      Type.Object({
        id: Type.String(),
        title: Type.String(),
        slug: Type.String(),
        deletedAt: Type.Union([Type.String(), Type.Null()]),
        blogId: Type.String(),
        blogName: Type.String(),
        blogSlug: Type.String(),
      }),
    ),
  },
  { $id: "Trash" },
);

// Registered once in app.ts; route schemas reference these with Type.Ref.
export const meSchemas = [
  TrashSchema,
  InboxItemSchema,
  SessionItemSchema,
  RevokedResponseSchema,
  RevisionItemSchema,
  OwnerBlogSummarySchema,
  OwnerBlogDetailSchema,
  OwnerArticleSchema,
  BlogCreateResponseSchema,
  ArticleCreateResponseSchema,
  OkResponseSchema,
  StatusResponseSchema,
  FollowingResponseSchema,
  LikedResponseSchema,
  RelationshipsResponseSchema,
  HandleResponseSchema,
];
