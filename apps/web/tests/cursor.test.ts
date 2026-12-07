import { describe, expect, it } from "vitest";
import { decodeCursor, encodeCursor } from "@/lib/social";

describe("feed cursor", () => {
  it("round-trips", () => {
    const cursor = { publishedAt: 1765150000000, id: "cmxdgyyly0001d7bqdekf9lhf" };
    expect(decodeCursor(encodeCursor(cursor))).toEqual(cursor);
  });

  it("returns null for missing or malformed input", () => {
    expect(decodeCursor(undefined)).toBeNull();
    expect(decodeCursor("")).toBeNull();
    expect(decodeCursor("not-a-cursor")).toBeNull();
    expect(decodeCursor("abc_theid")).toBeNull();
    expect(decodeCursor("123_")).toBeNull();
  });
});
