// src/lib/auth/require-admin.test.ts
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.hoisted(() => vi.fn());

vi.mock("@/auth", () => ({ auth: authMock }));

import { requireAdmin } from "./require-admin";

describe("requireAdmin", () => {
  beforeEach(() => {
    authMock.mockReset();
  });

  it("returns a 401 response without an authenticated user", async () => {
    authMock.mockResolvedValue(null);

    const result = await requireAdmin();

    expect(result.session).toBeNull();
    expect(result.error?.status).toBe(401);
    expect(await result.error?.json()).toEqual({ error: "Non autorisé" });
  });

  it("returns the authenticated session", async () => {
    const session = { user: { id: "admin" }, expires: "2099-01-01" };
    authMock.mockResolvedValue(session);

    await expect(requireAdmin()).resolves.toEqual({ session, error: null });
  });
});
