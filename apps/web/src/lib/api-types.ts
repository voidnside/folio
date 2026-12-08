import type { paths, components } from "@social-blogging/api-client";

// Types generated from the API's OpenAPI contract (pnpm contract).

type Ok200<Op> =
  Op extends { responses: { 200: { content: { "application/json": infer R } } } }
    ? R
    : never;

// Shared DTOs
export type ErrorShape = components["schemas"]["Error"];
export type ArticleCard = components["schemas"]["ArticleCard"];
export type ArticleDetail = components["schemas"]["ArticleDetail"];
export type AuthorProfile = components["schemas"]["AuthorProfile"];
export type BlogDetail = components["schemas"]["BlogDetail"];
export type OwnerBlogSummary = components["schemas"]["OwnerBlogSummary"];
export type OwnerBlogDetail = components["schemas"]["OwnerBlogDetail"];
export type OwnerArticle = components["schemas"]["OwnerArticle"];
export type BlogCreateResponse = components["schemas"]["BlogCreateResponse"];
export type ArticleCreateResponse =
  components["schemas"]["ArticleCreateResponse"];
export type OkResponse = components["schemas"]["OkResponse"];
export type StatusResponse = components["schemas"]["StatusResponse"];
export type FollowingResponse = components["schemas"]["FollowingResponse"];
export type LikedResponse = components["schemas"]["LikedResponse"];
export type RelationshipsResponse =
  components["schemas"]["RelationshipsResponse"];
export type HandleResponse = components["schemas"]["HandleResponse"];

// List/page responses
export type FeedPage = Ok200<paths["/api/v1/feed"]["get"]>;
export type ExplorePage = Ok200<paths["/api/v1/explore"]["get"]>;
export type InboxPage = Ok200<paths["/api/v1/me/notifications"]["get"]>;
export type Trash = components["schemas"]["Trash"];
export type SessionItem = components["schemas"]["SessionItem"];
export type AuthorArticlesPage = Ok200<
  paths["/api/v1/authors/{handle}/articles"]["get"]
>;
export type BlogArticlesPage = Ok200<
  paths["/api/v1/blogs/{slug}/articles"]["get"]
>;
export type OwnedBlogsPage = Ok200<paths["/api/v1/me/blogs"]["get"]>;
export type Relationships = Ok200<paths["/api/v1/me/relationships"]["get"]>;

// Cursor helper shared by the list pages.
export function withCursor(path: string, cursor: string | undefined): string {
  return cursor ? `${path}?cursor=${encodeURIComponent(cursor)}` : path;
}
