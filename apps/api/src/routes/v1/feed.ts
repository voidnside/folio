import { Type } from "@sinclair/typebox";

import { commonErrorResponses, CursorQuery, cursorPage, ArticleCardSchema } from "../../schemas/common";
import { requireSession } from "../../hooks/session";
import { getFeedPage } from "../../services/feed";
import type { FastifyInstance } from "fastify";
import type { TypeBoxTypeProvider } from "@fastify/type-provider-typebox";

// Authenticated reads for the signed-in reader.

export async function feedRoutes(server: FastifyInstance) {
  const app = server.withTypeProvider<TypeBoxTypeProvider>();
  app.get(
    "/api/v1/feed",
    {
      schema: {
        tags: ["feed"],
        summary: "Home feed: followed authors' published articles, newest first",
        querystring: CursorQuery,
        response: { 200: cursorPage(Type.Ref(ArticleCardSchema)), ...commonErrorResponses },
      },
    },
    async (request) => {
      const session = await requireSession(request);
      return getFeedPage(session.user.id, request.query.cursor);
    },
  );
}
