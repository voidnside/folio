// Cursor (keyset) pagination for newest-first article lists — the same
// (publishedAt, id) ordering and opaque cursor format the web app uses.
// Fixed page size of 20 (agreed API contract).

export const PAGE_SIZE = 20;

export type Cursor = { publishedAt: number; id: string };

export function encodeCursor(cursor: Cursor): string {
  return `${cursor.publishedAt}_${cursor.id}`;
}

export function decodeCursor(raw: string | undefined): Cursor | null {
  if (!raw) return null;
  const sep = raw.indexOf("_");
  if (sep <= 0) return null;
  const publishedAt = Number(raw.slice(0, sep));
  const id = raw.slice(sep + 1);
  if (!Number.isFinite(publishedAt) || !id) return null;
  return { publishedAt, id };
}

// Prisma `where` fragment continuing strictly after the cursor position.
export function keysetWhere(cursor: Cursor | null) {
  if (!cursor) return {};
  const at = new Date(cursor.publishedAt);
  return {
    OR: [
      { publishedAt: { lt: at } },
      { publishedAt: at, id: { lt: cursor.id } },
    ],
  };
}

// Reads PAGE_SIZE + 1 rows; the extra row signals that another page exists.
export function buildPage<Row extends { id: string; publishedAt: Date | null }>(
  rows: Row[],
): { items: Row[]; nextCursor: string | null } {
  const hasMore = rows.length > PAGE_SIZE;
  const items = hasMore ? rows.slice(0, PAGE_SIZE) : rows;
  const last = items[items.length - 1];
  const nextCursor =
    hasMore && last?.publishedAt
      ? encodeCursor({ publishedAt: last.publishedAt.getTime(), id: last.id })
      : null;
  return { items, nextCursor };
}
