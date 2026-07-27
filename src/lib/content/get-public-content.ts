// src/lib/content/get-public-content.ts
import { adminProjectToProject } from "@/lib/content/adapters";
import { getProjectsFile, getSettings } from "@/lib/content/blob-store";
import type { SiteSettings } from "@/types/admin";
import type { Project } from "@/types/project";

export async function getPublicProjects(): Promise<Project[]> {
  try {
    const file = await getProjectsFile();
    return file.projects.map(adminProjectToProject);
  } catch {
    const { staticProjectsToAdmin } = await import("@/lib/content/defaults");
    return staticProjectsToAdmin().map(adminProjectToProject);
  }
}

export async function getPublicSettings(): Promise<SiteSettings> {
  try {
    return await getSettings();
  } catch {
    const { defaultSettingsFromSiteContent } = await import("@/lib/content/defaults");
    return defaultSettingsFromSiteContent();
  }
}
