// Handle rules (settled for v1, 2026-12-07): 3–24 characters, lowercase
// letters, digits, and underscores, stored lowercase. Handles can be changed
// by the account owner.
//
// This is the authoritative copy for server-side enforcement; the web copy is
// used for form feedback until the web migration slices are complete.
export const HANDLE_PATTERN = /^[a-z0-9_]{3,24}$/;

export const HANDLE_ERROR =
  "Handles are 3–24 characters: lowercase letters, numbers, and underscores.";

export function normalizeHandle(input: string): string {
  return input.trim().toLowerCase();
}

export type HandleValidation =
  | { ok: true; handle: string }
  | { ok: false; error: string };

export function validateHandle(input: string): HandleValidation {
  const handle = normalizeHandle(input);
  if (!HANDLE_PATTERN.test(handle)) {
    return { ok: false, error: HANDLE_ERROR };
  }
  return { ok: true, handle };
}
