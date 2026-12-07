import type { FastifyRequest } from "fastify";
import { fromNodeHeaders } from "better-auth/node";

import { auth } from "../auth";
import { ApiError } from "../errors";

export type Session = NonNullable<
  Awaited<ReturnType<typeof auth.api.getSession>>
>;

// Session reads always go through Better Auth against this request's cookies.
export async function getSession(request: FastifyRequest) {
  return auth.api.getSession({
    headers: fromNodeHeaders(request.headers),
  });
}

export async function requireSession(request: FastifyRequest): Promise<Session> {
  const session = await getSession(request);
  if (!session) {
    throw ApiError.unauthorized();
  }
  return session;
}
