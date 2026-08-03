// src/lib/content/adapters.test.ts
import { describe, expect, it } from "vitest";
import { adminProjectToProject, configuredSocials } from "./adapters";
import type { AdminProject, SiteSettings } from "@/types/admin";

describe("adminProjectToProject", () => {
  it("maps Blob project to gallery Project shape", () => {
    const input: AdminProject = {
      id: "venum-mma",
      title: "Venum",
      imageUrl: "https://example.blob.vercel-storage.com/projects/venum.png",
      createdAt: "2026-07-27T10:00:00.000Z",
    };
    const result = adminProjectToProject(input);
    expect(result.id).toBe("venum-mma");
    expect(result.title).toBe("Venum");
    expect(result.image).toBe(input.imageUrl);
    expect(result.alt).toBe("Venum");
  });
});

describe("configuredSocials", () => {
  it("omits empty social URLs", () => {
    const settings: SiteSettings = {
      email: "a@b.c",
      responseTime: "24h",
      socials: {
        instagram: "https://instagram.com/corvus",
        linkedin: "",
        facebook: undefined,
        x: "https://x.com/corvus",
      },
    };
    expect(configuredSocials(settings)).toEqual([
      { network: "instagram", url: "https://instagram.com/corvus" },
      { network: "x", url: "https://x.com/corvus" },
    ]);
  });
});
