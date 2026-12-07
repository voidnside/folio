import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

const API_ORIGIN = process.env.API_ORIGIN ?? "http://localhost:4000";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  handle: string;
  emailVerified: boolean;
  image: string | null;
};

export type Session = {
  user: SessionUser;
  session: { id: string; userId: string; expiresAt: string };
};

// The API owns Better Auth; the web reads the session by forwarding the
// request cookies to the API. Deduplicated per render pass, plain
// request-time read so sign-out is reflected immediately.
export const getSession = cache(async (): Promise<Session | null> => {
  const headersList = await headers();
  const cookie = headersList.get("cookie");

  const response = await fetch(`${API_ORIGIN}/api/auth/get-session`, {
    headers: cookie ? { cookie } : {},
    cache: "no-store",
  });
  if (!response.ok) {
    return null;
  }

  const data: unknown = await response.json().catch(() => null);
  if (!data || typeof data !== "object" || !("user" in data)) {
    return null;
  }
  return data as Session;
});

export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) {
    redirect("/sign-in");
  }
  return session;
}
