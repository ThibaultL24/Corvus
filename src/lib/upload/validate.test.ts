// src/lib/upload/validate.test.ts
import { describe, expect, it } from "vitest";
import { validateImageFile } from "./validate";

describe("validateImageFile", () => {
  it("accepts png under 5MB", () => {
    expect(validateImageFile({ type: "image/png", size: 1000 })).toEqual({ ok: true });
  });
  it("rejects pdf", () => {
    expect(validateImageFile({ type: "application/pdf", size: 1000 }).ok).toBe(false);
  });
  it("rejects oversized file", () => {
    expect(validateImageFile({ type: "image/jpeg", size: 6 * 1024 * 1024 }).ok).toBe(false);
  });
});
