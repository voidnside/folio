import { describe, expect, it } from "vitest";
import { normalizeHandle, validateHandle } from "@/lib/handle";

describe("normalizeHandle", () => {
  it("trims and lowercases", () => {
    expect(normalizeHandle("  Alice_Writes ")).toBe("alice_writes");
  });
});

describe("validateHandle", () => {
  it("accepts the allowed character set", () => {
    expect(validateHandle("alice_writes")).toEqual({
      ok: true,
      handle: "alice_writes",
    });
    expect(validateHandle("a1_b2_c3")).toEqual({ ok: true, handle: "a1_b2_c3" });
  });

  it("normalizes before validating", () => {
    expect(validateHandle(" Alice_Writes ")).toEqual({
      ok: true,
      handle: "alice_writes",
    });
  });

  it("enforces the 3–24 character bounds", () => {
    expect(validateHandle("ab").ok).toBe(false);
    expect(validateHandle("abc").ok).toBe(true);
    expect(validateHandle("a".repeat(24)).ok).toBe(true);
    expect(validateHandle("a".repeat(25)).ok).toBe(false);
  });

  it("rejects characters outside [a-z0-9_]", () => {
    expect(validateHandle("with-dash").ok).toBe(false);
    expect(validateHandle("with space").ok).toBe(false);
    expect(validateHandle("with.dot").ok).toBe(false);
    expect(validateHandle("").ok).toBe(false);
    expect(validateHandle("   ").ok).toBe(false);
  });
});
