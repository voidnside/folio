import { Type } from "@sinclair/typebox";
import type { FastifyInstance } from "fastify";
import type { TypeBoxTypeProvider } from "@fastify/type-provider-typebox";

import { requireSession } from "../../hooks/session";
import { commonErrorResponses } from "../../schemas/common";
import {
  FollowingResponseSchema,
  HandleBodySchema,
  HandleResponseSchema,
  LikedResponseSchema,
  RelationshipsQuerySchema,
  RelationshipsResponseSchema,
} from "../../schemas/me";
import * as owner from "../../services/owner";

function parseIds(csv: string | undefined): string[] {
  if (!csv) return [];
  return csv
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

// Signed-in reader/account routes: relationships (idempotent PUT/DELETE),
// batched viewer state, and handle changes.

export async function meRoutes(server: FastifyInstance) {
  const app = server.withTypeProvider<TypeBoxTypeProvider>();

  app.get(
    "/api/v1/me/relationships",
    {
      schema: {
        tags: ["me"],
        summary: "Batched follow/like state for visible authors and articles",
        querystring: RelationshipsQuerySchema,
        response: {
          200: Type.Ref(RelationshipsResponseSchema),
          ...commonErrorResponses,
        },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.getRelationships(
        session.user.id,
        parseIds(request.query.authorIds),
        parseIds(request.query.postIds),
      );
    },
  );

  app.put(
    "/api/v1/me/follows/:authorId",
    {
      schema: {
        tags: ["me"],
        summary: "Ensure a follow exists (idempotent)",
        params: Type.Object({ authorId: Type.String() }),
        response: {
          200: Type.Ref(FollowingResponseSchema),
          ...commonErrorResponses,
        },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.follow(session.user.id, request.params.authorId);
    },
  );

  app.delete(
    "/api/v1/me/follows/:authorId",
    {
      schema: {
        tags: ["me"],
        summary: "Remove a follow if present (idempotent)",
        params: Type.Object({ authorId: Type.String() }),
        response: {
          200: Type.Ref(FollowingResponseSchema),
          ...commonErrorResponses,
        },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.unfollow(session.user.id, request.params.authorId);
    },
  );

  app.put(
    "/api/v1/me/likes/:articleId",
    {
      schema: {
        tags: ["me"],
        summary: "Ensure a like exists (idempotent; published articles only)",
        params: Type.Object({ articleId: Type.String() }),
        response: { 200: Type.Ref(LikedResponseSchema), ...commonErrorResponses },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.like(session.user.id, request.params.articleId);
    },
  );

  app.delete(
    "/api/v1/me/likes/:articleId",
    {
      schema: {
        tags: ["me"],
        summary: "Remove a like if present (idempotent)",
        params: Type.Object({ articleId: Type.String() }),
        response: { 200: Type.Ref(LikedResponseSchema), ...commonErrorResponses },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.unlike(session.user.id, request.params.articleId);
    },
  );

  app.patch(
    "/api/v1/me/handle",
    {
      schema: {
        tags: ["me"],
        summary: "Change the signed-in user's handle",
        body: HandleBodySchema,
        response: { 200: Type.Ref(HandleResponseSchema), ...commonErrorResponses },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return owner.changeHandle(session.user.id, request.body.handle);
    },
  );
}
