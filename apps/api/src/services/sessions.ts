import type { FastifyRequest } from "fastify";
import { fromNodeHeaders } from "better-auth/node";

import { auth } from "../auth";
import { ApiError } from "../errors";

// Session management via Better Auth's own APIs. Tokens and IP addresses
// never leave the API: revocation looks the token up server-side (settled
// rule: show device/browser and last activity, never IPs).

function authHeaders(request: FastifyRequest) {
  return fromNodeHeaders(request.headers);
}

function iso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

export async function listMySessions(request: FastifyRequest) {
  const headers = authHeaders(request);
  const [sessions, current] = await Promise.all([
    auth.api.listSessions({ headers }),
    auth.api.getSession({ headers }),
  ]);
  return sessions.map((session) => ({
    id: session.id,
    createdAt: iso(session.createdAt),
    expiresAt: iso(session.expiresAt),
    userAgent: session.userAgent ?? null,
    current: session.id === current?.session.id,
  }));
}

export async function revokeOneSession(
  request: FastifyRequest,
  sessionId: string,
) {
  const headers = authHeaders(request);
  const sessions = await auth.api.listSessions({ headers });
  const target = sessions.find((session) => session.id === sessionId);
  if (!target) {
    throw ApiError.notFound("Session not found.");
  }
  await auth.api.revokeSession({
    body: { token: target.token },
    headers,
  });
  return { ok: true };
}

export async function revokeOtherSessions(request: FastifyRequest) {
  const headers = authHeaders(request);
  const [sessions, current] = await Promise.all([
    auth.api.listSessions({ headers }),
    auth.api.getSession({ headers }),
  ]);
  let revoked = 0;
  for (const session of sessions) {
    if (session.id === current?.session.id) continue;
    await auth.api.revokeSession({
      body: { token: session.token },
      headers,
    });
    revoked += 1;
  }
  return { ok: true, revoked };
}
