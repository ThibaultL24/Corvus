// src/lib/content/blob-store.ts
import { del, list, put } from "@vercel/blob";

import { defaultSettingsFromSiteContent, staticProjectsToAdmin } from "@/lib/content/defaults";
import type { AdminProject, ProjectsFile, SiteSettings } from "@/types/admin";

const PROJECTS_PATH = "content/projects.json";
const SETTINGS_PATH = "content/settings.json";

async function readJsonBlob<T>(pathname: string): Promise<T | null> {
  try {
    const { blobs } = await list({ prefix: pathname });
    const match = blobs.find((b) => b.pathname === pathname);
    if (!match) return null;
    const res = await fetch(match.url, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function getProjectsFile(): Promise<ProjectsFile> {
  const data = await readJsonBlob<ProjectsFile>(PROJECTS_PATH);
  if (data?.projects) return data;
  return { projects: staticProjectsToAdmin() };
}

export async function putProjectsFile(data: ProjectsFile): Promise<void> {
  await put(PROJECTS_PATH, JSON.stringify(data, null, 2), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}

export async function getSettings(): Promise<SiteSettings> {
  const data = await readJsonBlob<SiteSettings>(SETTINGS_PATH);
  return data ?? defaultSettingsFromSiteContent();
}

export async function putSettings(data: SiteSettings): Promise<void> {
  await put(SETTINGS_PATH, JSON.stringify(data, null, 2), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}

export async function ensureProjectsSeeded(): Promise<ProjectsFile> {
  const existing = await readJsonBlob<ProjectsFile>(PROJECTS_PATH);
  if (existing?.projects) return existing;
  const seeded = { projects: staticProjectsToAdmin() };
  await putProjectsFile(seeded);
  return seeded;
}

export async function ensureSettingsSeeded(): Promise<SiteSettings> {
  const existing = await readJsonBlob<SiteSettings>(SETTINGS_PATH);
  if (existing) return existing;
  const seeded = defaultSettingsFromSiteContent();
  await putSettings(seeded);
  return seeded;
}

export async function uploadProjectImage(id: string, file: File): Promise<string> {
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const pathname = `projects/${id}.${ext}`;
  const blob = await put(pathname, file, {
    access: "public",
    contentType: file.type,
    addRandomSuffix: false,
    allowOverwrite: true,
  });
  return blob.url;
}

export function isVercelBlobUrl(url: string): boolean {
  return url.includes(".blob.vercel-storage.com");
}

export async function deleteBlobIfRemote(url: string): Promise<void> {
  if (!isVercelBlobUrl(url)) return;
  await del(url);
}

export async function addProject(project: AdminProject): Promise<ProjectsFile> {
  const file = await ensureProjectsSeeded();
  const next = { projects: [project, ...file.projects.filter((p) => p.id !== project.id)] };
  await putProjectsFile(next);
  return next;
}

export async function removeProject(id: string): Promise<ProjectsFile> {
  const file = await ensureProjectsSeeded();
  const target = file.projects.find((p) => p.id === id);
  if (target) await deleteBlobIfRemote(target.imageUrl);
  const next = { projects: file.projects.filter((p) => p.id !== id) };
  await putProjectsFile(next);
  return next;
}
