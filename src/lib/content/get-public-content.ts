// src/lib/content/get-public-content.ts
import { projects as staticProjects } from "@/data/projects";
import { adminProjectToProject } from "@/lib/content/adapters";
import { getSettings, getStoredProjectsFile } from "@/lib/content/blob-store";
import type { SiteSettings } from "@/types/admin";
import type { Project } from "@/types/project";

/**
 * Returns the static projects verbatim (preserving category, format, alt
 * text, etc.) when Blob is unconfigured or has never been seeded, and only
 * maps through `adminProjectToProject` for projects actually managed via
 * the admin dashboard.
 */
export async function getPublicProjects(): Promise<Project[]> {
  try {
    const stored = await getStoredProjectsFile();
    if (!stored) return staticProjects;
    return stored.projects.map(project =>
      staticProjects.find(original => original.image === project.imageUrl && original.title === project.title)
      ?? adminProjectToProject(project));
  } catch {
    console.error("Corvus: catalogue unavailable, serving original projects");
    return staticProjects;
  }
}

export async function getPublicSettings(): Promise<SiteSettings> {
  try {
    return await getSettings();
  } catch {
    console.error("Corvus: settings unavailable");
    const { defaultSettingsFromSiteContent } = await import("@/lib/content/defaults");
    return defaultSettingsFromSiteContent();
  }
}
