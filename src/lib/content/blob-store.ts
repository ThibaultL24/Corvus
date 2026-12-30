import { BlobNotFoundError, BlobPreconditionFailedError, head, list, put } from "@vercel/blob";

import { defaultSettingsFromSiteContent, staticProjectsToAdmin } from "@/lib/content/defaults";
import type { AdminProject, ProjectsFile, SiteSettings } from "@/types/admin";

const PROJECTS = "content/projects.json";
const SETTINGS = "content/settings.json";
type Catalogue = ProjectsFile & { archived?: AdminProject[] };
type Snapshot<T> = { data: T; version: string };

export class ContentConflict extends Error {}

function requireToken() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw new Error("BLOB_READ_WRITE_TOKEN missing");
}

function normalize(tag: string) {
  return tag.replace(/^W\//, "").replace(/^"|"$/g, "");
}

// Never pair an old CDN response with a newer version from the storage API.
async function read<T>(path: string, initial: () => T): Promise<Snapshot<T>> {
  requireToken();
  // Listing is an advanced operation. Only the manual recovery view needs it.
  const file = await head(path).catch(error => {
    if (error instanceof BlobNotFoundError) return null;
    throw error;
  });
  if (!file) return { data: initial(), version: "absent" };
  if (!file.etag) throw new Error("Missing storage version");
  const url = new URL(file.url);
  url.searchParams.set("v", normalize(file.etag));
  const result = await fetch(url, { cache: "no-store" });
  if (!result.ok) throw new Error("Blob HTTP " + result.status);
  if (normalize(result.headers.get("etag") ?? "") !== normalize(file.etag)) {
    throw new ContentConflict("Stale CDN response");
  }
  return { data: await result.json() as T, version: file.etag };
}

async function commit<T>(path: string, before: Snapshot<T>, data: T) {
  const options = { access: "public", contentType: "application/json" } as const;
  const existing = before.version !== "absent";
  if (existing) {
    // Preserve the previous public document under a unique, immutable name.
    await put("history/" + path, JSON.stringify(before.data), {
      ...options, addRandomSuffix: true, allowOverwrite: false,
    });
  }
  try {
    const saved = await put(path, JSON.stringify(data), {
      ...options, addRandomSuffix: false, cacheControlMaxAge: 60,
      ...(existing ? { allowOverwrite: true, ifMatch: before.version } : { allowOverwrite: false }),
    });
    if (!saved.etag) throw new Error("Missing write confirmation");
    return saved.etag;
  } catch (error) {
    if (error instanceof BlobPreconditionFailedError) throw new ContentConflict();
    throw error;
  }
}

function validProject(p: AdminProject) {
  return p && [p.id, p.title, p.imageUrl, p.createdAt].every(v => typeof v === "string" && v.length);
}

async function catalogue() {
  const snapshot = await read<Catalogue>(PROJECTS, () => ({ projects: [] }));
  const { projects, archived = [] } = snapshot.data;
  if (!Array.isArray(projects) || !Array.isArray(archived) ||
      !projects.every(validProject) || !archived.every(validProject)) {
    throw new Error("Invalid catalogue");
  }
  const known = [...projects, ...archived];
  const missing = staticProjectsToAdmin().filter(p =>
    !known.some(x => x.id === p.id || x.imageUrl === p.imageUrl));
  return { snapshot, projects: [...projects, ...missing], archived };
}

export async function getStoredProjectsFile(): Promise<ProjectsFile | null> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null;
  const { projects } = await catalogue();
  return { projects };
}

export async function getProjectsFile(): Promise<ProjectsFile> {
  return await getStoredProjectsFile() ?? { projects: staticProjectsToAdmin() };
}

export async function ensureProjectsSeeded(): Promise<ProjectsFile> {
  requireToken();
  return getProjectsFile();
}

async function change(edit: (data: Required<Catalogue>) => void): Promise<ProjectsFile> {
  for (let attempt = 0; ; attempt++) {
    try {
      const { snapshot, projects, archived } = await catalogue();
      const next = { projects, archived: [...archived] };
      edit(next);
      await commit(PROJECTS, snapshot, next);
      return { projects: next.projects };
    } catch (error) {
      if (!(error instanceof ContentConflict) || attempt >= 3) throw error;
      await new Promise(resolve => setTimeout(resolve, 100 * (attempt + 1)));
    }
  }
}

export async function addProject(project: AdminProject) {
  return change(data => {
    if (data.projects.some(p => p.imageUrl === project.imageUrl)) return;
    data.archived = data.archived.filter(p => p.imageUrl !== project.imageUrl);
    data.projects.unshift(project);
  });
}

export async function removeProject(id: string) {
  return change(data => {
    const index = data.projects.findIndex(p => p.id === id);
    if (index >= 0) data.archived.push(...data.projects.splice(index, 1));
  });
}

export async function recoverable() {
  const { projects, archived } = await catalogue();
  const known = new Set([...projects, ...archived].map(p => p.imageUrl));
  const candidates = [...archived];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: "projects/", cursor });
    for (const blob of page.blobs) {
      if (!known.has(blob.url) && /\.(png|jpe?g|webp)$/i.test(blob.pathname)) {
        candidates.push({ id: blob.pathname, title: "", imageUrl: blob.url,
          createdAt: blob.uploadedAt.toISOString() });
      }
    }
    cursor = page.cursor;
  } while (cursor);
  return candidates;
}

export async function verifyImage(url: string) {
  if (staticProjectsToAdmin().some(p => p.imageUrl === url)) return;
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || !/^[a-z0-9-]+\.public\.blob\.vercel-storage\.com$/i.test(parsed.hostname)
      || !parsed.pathname.startsWith("/projects/")) throw new Error("Invalid image URL");
  const metadata = await head(parsed.pathname.slice(1));
  if (metadata.url !== url || !/^image\/(png|jpeg|webp)$/i.test(metadata.contentType)) {
    throw new Error("Unverified image");
  }
}

export async function settingsSnapshot() {
  const snapshot = await read<SiteSettings>(SETTINGS, defaultSettingsFromSiteContent);
  const s = snapshot.data;
  if (!s?.email || !s.responseTime || !s.socials || typeof s.socials !== "object") {
    throw new Error("Invalid settings");
  }
  return snapshot;
}

export async function getSettings() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return defaultSettingsFromSiteContent();
  return (await settingsSnapshot()).data;
}

export async function putSettings(data: SiteSettings, version: string | null) {
  const before = await settingsSnapshot();
  if (before.version !== version) throw new ContentConflict();
  return commit(SETTINGS, before, data);
}
