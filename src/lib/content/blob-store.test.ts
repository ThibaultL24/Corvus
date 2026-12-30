import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BlobNotFoundError, BlobPreconditionFailedError } from "@vercel/blob";
import {
  addProject, ContentConflict, ensureProjectsSeeded, getProjectsFile, putSettings,
  recoverable, removeProject, settingsSnapshot, verifyImage,
} from "./blob-store";
import { staticProjectsToAdmin } from "./defaults";

const api = vi.hoisted(() => ({ list: vi.fn(), put: vi.fn(), head: vi.fn() }));
vi.mock("@vercel/blob", () => ({ ...api, BlobNotFoundError: class extends Error {}, BlobPreconditionFailedError: class extends Error {} }));

const url = "https://demo.public.blob.vercel-storage.com/";
const path = "content/projects.json";
const picture = { id: "a", title: "A", imageUrl: url + "projects/a.jpg", createdAt: "2026-01-01" };
let body: unknown;
let version: string;

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test-token");
  version = "1";
  body = { projects: [picture] };
  api.head.mockImplementation(async name => ({ url: url + name, etag: version }));
  vi.stubGlobal("fetch", vi.fn(async () => Response.json(body, { headers: { etag: version } })));
  api.put.mockImplementation(async (name, value, options) => {
    if (name.startsWith("history/")) return { etag: "backup" };
    if (options.ifMatch !== version) throw new BlobPreconditionFailedError();
    body = JSON.parse(value);
    version = String(Number(version) + 1);
    return { etag: version };
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Corvus catalogue", () => {
  it("keeps all originals alongside uploads without writing on read", async () => {
    expect((await getProjectsFile()).projects).toEqual([picture, ...staticProjectsToAdmin()]);
    expect(staticProjectsToAdmin()).toHaveLength(31);
    expect(api.put).not.toHaveBeenCalled();
  });
  it("never seeds on missing credentials or an absent catalogue", async () => {
    api.head.mockRejectedValue(new BlobNotFoundError());
    expect((await ensureProjectsSeeded()).projects).toHaveLength(31);
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "");
    await expect(ensureProjectsSeeded()).rejects.toThrow("BLOB_READ_WRITE_TOKEN");
    expect(api.put).not.toHaveBeenCalled();
  });
  it("does not list blobs on ordinary reads", async () => {
    await getProjectsFile();
    body = { email: "studio@example.org", responseTime: "24h", socials: {} };
    await settingsSnapshot();
    expect(api.list).not.toHaveBeenCalled();
  });
  it("fails closed on a suspended store", async () => {
    api.head.mockRejectedValue(new Error("quota"));
    await expect(addProject(picture)).rejects.toThrow("quota");
    expect(api.put).not.toHaveBeenCalled();
  });
  it("only creates with overwrite disabled", async () => {
    api.head.mockRejectedValue(new BlobNotFoundError());
    api.put.mockResolvedValue({ etag: "new" });
    await addProject(picture);
    expect(api.put).toHaveBeenCalledWith(path, expect.any(String), expect.objectContaining({ allowOverwrite: false }));
  });
  it.each([401, 404, 503])("never writes after HTTP %i", async status => {
    vi.stubGlobal("fetch", async () => new Response(null, { status }));
    await expect(addProject(picture)).rejects.toThrow(String(status));
    expect(api.put).not.toHaveBeenCalled();
  });
  it("blocks invalid JSON structure", async () => {
    body = { projects: [{}] };
    await expect(removeProject("a")).rejects.toThrow();
    expect(api.put).not.toHaveBeenCalled();
  });
  it("blocks an old CDN response", async () => {
    vi.stubGlobal("fetch", async () => Response.json(body, { headers: { etag: "old" } }));
    await expect(getProjectsFile()).rejects.toBeInstanceOf(ContentConflict);
    expect(api.put).not.toHaveBeenCalled();
  });
  it("merges two concurrent additions and preserves history", async () => {
    await Promise.all(["b","c"].map(id => addProject({ ...picture, id, imageUrl: url + id })));
    const ids = (await getProjectsFile()).projects.map(p => p.id);
    expect(ids).toEqual(expect.arrayContaining(["a","b","c"]));
    expect(ids).toHaveLength(staticProjectsToAdmin().length + 3);
    expect(api.put.mock.calls[0][0]).toBe("history/" + path);
  });
  it("archives originals, restores them once, and never deletes the file", async () => {
    const first = staticProjectsToAdmin()[0];
    await removeProject(first.id);
    expect((await getProjectsFile()).projects).not.toContainEqual(first);
    await addProject(first);
    await addProject(first);
    expect((await getProjectsFile()).projects).toHaveLength(staticProjectsToAdmin().length + 1);
  });
  it("finds unlisted uploads across pages without publishing them", async () => {
    const orphan = url + "projects/b.jpg";
    api.list
      .mockResolvedValueOnce({ blobs: [{ url: picture.imageUrl }], cursor: "more" })
      .mockResolvedValueOnce({ blobs: [{ url: orphan, pathname: "projects/b.jpg", uploadedAt: new Date() }] });
    expect((await recoverable()).map(p => p.imageUrl)).toEqual([orphan]);
    expect(api.put).not.toHaveBeenCalled();
  });
  it("requires images from this store", async () => {
    api.head.mockResolvedValue({ url: picture.imageUrl, contentType: "image/jpeg" });
    await verifyImage(picture.imageUrl);
    await expect(verifyImage(picture.imageUrl.replace("demo.", "other."))).rejects.toThrow();
  });
  it("rejects stale settings forms", async () => {
    body = { email: "studio@example.org", responseTime: "24h", socials: {} };
    const { data } = await settingsSnapshot();
    await expect(putSettings(data, "old")).rejects.toBeInstanceOf(ContentConflict);
    expect(api.put).not.toHaveBeenCalled();
  });
});
