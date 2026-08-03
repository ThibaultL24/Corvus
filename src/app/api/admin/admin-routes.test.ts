// src/app/api/admin/admin-routes.test.ts
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
}));

const blobMocks = vi.hoisted(() => ({
  addProject: vi.fn(),
  ensureProjectsSeeded: vi.fn(),
  ensureSettingsSeeded: vi.fn(),
  putSettings: vi.fn(),
  removeProject: vi.fn(),
}));

const cacheMocks = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
}));

const clientBlobMocks = vi.hoisted(() => ({
  handleUpload: vi.fn(),
}));

vi.mock("@/lib/auth/require-admin", () => authMocks);
vi.mock("@/lib/content/blob-store", () => blobMocks);
vi.mock("next/cache", () => cacheMocks);
vi.mock("@vercel/blob/client", () => clientBlobMocks);

import { GET as getProjects, POST as postProject } from "./projects/route";
import { DELETE as deleteProject } from "./projects/[id]/route";
import { GET as getSettings, PUT as putSettings } from "./settings/route";
import { POST as uploadImage } from "./upload/route";

describe("admin API routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.BLOB_READ_WRITE_TOKEN = "test-token";
    authMocks.requireAdmin.mockResolvedValue({ session: { user: { id: "admin" } }, error: null });
  });

  it("returns 503 when settings cannot be seeded", async () => {
    blobMocks.ensureSettingsSeeded.mockRejectedValue(new Error("Blob unavailable"));

    const response = await getSettings();

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      error: "Le stockage de configuration est temporairement indisponible.",
    });
  });

  it("trims settings and social links before saving", async () => {
    blobMocks.putSettings.mockResolvedValue(undefined);
    const request = new Request("http://localhost/api/admin/settings", {
      method: "PUT",
      body: JSON.stringify({
        email: " admin@example.com ",
        responseTime: " 24 heures ",
        socials: {
          instagram: " https://instagram.com/corvus ",
          linkedin: " ",
          x: " https://x.com/corvus ",
        },
      }),
    });

    const response = await putSettings(request);

    expect(response.status).toBe(200);
    expect(blobMocks.putSettings).toHaveBeenCalledWith({
      email: "admin@example.com",
      responseTime: "24 heures",
      socials: {
        instagram: "https://instagram.com/corvus",
        x: "https://x.com/corvus",
      },
    });
    expect(cacheMocks.revalidatePath).toHaveBeenCalledWith("/");
  });

  it("rejects malformed settings JSON", async () => {
    const request = new Request("http://localhost/api/admin/settings", {
      method: "PUT",
      body: "{invalid",
    });

    const response = await putSettings(request);

    expect(response.status).toBe(400);
    expect(blobMocks.putSettings).not.toHaveBeenCalled();
  });

  it("creates a project with a slug and suffix", async () => {
    blobMocks.addProject.mockImplementation(async (project) => ({ projects: [project] }));
    const request = new Request("http://localhost/api/admin/projects", {
      method: "POST",
      body: JSON.stringify({ title: "Été Créatif", imageUrl: "https://example.com/image.webp" }),
    });

    const response = await postProject(request);
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body.projects[0]).toMatchObject({
      title: "Été Créatif",
      imageUrl: "https://example.com/image.webp",
    });
    expect(body.projects[0].id).toMatch(/^ete-creatif-[a-z0-9]+$/);
    expect(cacheMocks.revalidatePath).toHaveBeenCalledWith("/");
  });

  it("returns 503 when projects cannot be seeded", async () => {
    blobMocks.ensureProjectsSeeded.mockRejectedValue(new Error("Blob unavailable"));

    const response = await getProjects();

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      error: "Le stockage des projets est temporairement indisponible.",
    });
  });

  it("deletes a project by route id", async () => {
    blobMocks.removeProject.mockResolvedValue({ projects: [] });

    const response = await deleteProject(new Request("http://localhost"), {
      params: Promise.resolve({ id: "projet-1" }),
    });

    expect(response.status).toBe(200);
    expect(blobMocks.removeProject).toHaveBeenCalledWith("projet-1");
    expect(cacheMocks.revalidatePath).toHaveBeenCalledWith("/");
  });

  it("issues an admin client-upload token limited to project images and 15MB", async () => {
    clientBlobMocks.handleUpload.mockImplementation(async ({ onBeforeGenerateToken }) => ({
      type: "blob.generate-client-token",
      clientToken: "token",
      options: await onBeforeGenerateToken("projects/affiche.png", null, false),
    }));
    const response = await uploadImage(
      new Request("http://localhost/api/admin/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "blob.generate-client-token",
          payload: { pathname: "projects/affiche.png", clientPayload: null, multipart: false },
        }),
      }),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      options: {
        allowedContentTypes: ["image/jpeg", "image/png", "image/webp"],
        maximumSizeInBytes: 15 * 1024 * 1024,
        allowOverwrite: false,
      },
    });
  });
});
