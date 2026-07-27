// src/lib/content/blob-store.test.ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const blobMocks = vi.hoisted(() => ({
  list: vi.fn(),
  put: vi.fn(),
}));

vi.mock("@vercel/blob", () => ({
  del: vi.fn(),
  list: blobMocks.list,
  put: blobMocks.put,
}));

import { ensureProjectsSeeded, getProjectsFile } from "./blob-store";

describe("Blob content reads", () => {
  beforeEach(() => {
    blobMocks.list.mockReset();
    blobMocks.put.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("returns project defaults when Blob is unconfigured", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "");

    const result = await getProjectsFile();

    expect(result.projects.length).toBeGreaterThan(0);
    expect(blobMocks.list).not.toHaveBeenCalled();
  });

  it("refuses to seed projects when Blob is unconfigured", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "");

    await expect(ensureProjectsSeeded()).rejects.toThrow("BLOB_READ_WRITE_TOKEN");
    expect(blobMocks.put).not.toHaveBeenCalled();
  });

  it("rethrows Blob read failures without seeding", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test-token");
    const readError = new Error("Blob authentication failed");
    blobMocks.list.mockRejectedValue(readError);

    await expect(ensureProjectsSeeded()).rejects.toBe(readError);
    expect(blobMocks.put).not.toHaveBeenCalled();
  });

  it("rethrows failed Blob fetches without seeding", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test-token");
    blobMocks.list.mockResolvedValue({
      blobs: [{ pathname: "content/projects.json", url: "https://example.test/projects.json" }],
    });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 401 }));

    await expect(ensureProjectsSeeded()).rejects.toThrow("401");
    expect(blobMocks.put).not.toHaveBeenCalled();
  });

  it("seeds projects when the configured Blob is not found", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test-token");
    blobMocks.list.mockResolvedValue({ blobs: [] });
    blobMocks.put.mockResolvedValue({ url: "https://example.test/content/projects.json" });

    const result = await ensureProjectsSeeded();

    expect(result.projects.length).toBeGreaterThan(0);
    expect(blobMocks.put).toHaveBeenCalledOnce();
  });
});
