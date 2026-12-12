import "server-only";

import { headers } from "next/headers";

const API_ORIGIN = process.env.API_ORIGIN ?? "http://localhost:4000";

// The web app talks to the API over HTTP for every domain operation,
// forwarding the request cookies so the API resolves the same session.
export class ApiRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

// Returns the API error message when this is an API failure (for form
// state), otherwise null so callers can rethrow framework errors such as
// redirect() results.
export function apiErrorMessage(err: unknown): string | null {
  return err instanceof ApiRequestError ? err.message : null;
}

export function isNotFound(err: unknown): boolean {
  return err instanceof ApiRequestError && err.status === 404;
}

async function request<T>(
  path: string,
  init?: { method?: string; body?: unknown },
): Promise<T> {
  const headerStore = await headers();
  const cookie = headerStore.get("cookie");

  const response = await fetch(`${API_ORIGIN}${path}`, {
    method: init?.method ?? "GET",
    headers: {
      ...(cookie ? { cookie } : {}),
      ...(init?.body !== undefined
        ? { "content-type": "application/json" }
        : {}),
    },
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });

  if (!response.ok) {
    let error: { code?: string; message?: string } | undefined;
    try {
      error = (
        (await response.json()) as {
          error?: { code?: string; message?: string };
        }
      ).error;
    } catch {
      // Non-JSON error body; fall through to the generic message.
    }
    throw new ApiRequestError(
      response.status,
      error?.code ?? "UNKNOWN_ERROR",
      error?.message ?? `Request failed with status ${response.status}`,
    );
  }

  return (await response.json()) as T;
}

export const apiGet = <T>(path: string): Promise<T> => request<T>(path);
export const apiPost = <T>(path: string, body: unknown): Promise<T> =>
  request<T>(path, { method: "POST", body });
export const apiPut = <T>(path: string, body: unknown): Promise<T> =>
  request<T>(path, { method: "PUT", body });
export const apiPatch = <T>(path: string, body: unknown): Promise<T> =>
  request<T>(path, { method: "PATCH", body });
export const apiDelete = <T>(path: string): Promise<T> =>
  request<T>(path, { method: "DELETE" });
