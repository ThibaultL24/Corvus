// src/lib/auth/password.test.ts
import { describe, expect, it } from "vitest";

import { hashPassword, verifyPassword } from "./password";

describe("password helpers", () => {
  it("verifies the password used to create a hash", async () => {
    const passwordHash = await hashPassword("secret");

    await expect(verifyPassword("secret", passwordHash)).resolves.toBe(true);
  });

  it("rejects a different password", async () => {
    const passwordHash = await hashPassword("secret");

    await expect(verifyPassword("incorrect", passwordHash)).resolves.toBe(false);
  });
});
