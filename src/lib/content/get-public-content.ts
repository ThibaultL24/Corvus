// src/lib/content/get-public-content.ts
import { unstable_cache } from "next/cache";
import { projects as staticProjects } from "@/data/projects";
import { adminProjectToProject } from "@/lib/content/adapters";
import { getSettings, getStoredProjectsFile } from "@/lib/content/blob-store";
import type { SiteSettings } from "@/types/admin";
import type { Project } from "@/types/project";

// Public data only. Admin mutations call revalidatePath("/") after each write.
// Keep the fallback inside the cache so a suspension does not cause a retry per visit.
export const getPublicProjects = unstable_cache(async (): Promise<Project[]> => {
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
}, ["corvus-gallery-v3"], { revalidate: 3600 });

export const getPublicSettings = unstable_cache(async (): Promise<SiteSettings> => {
  try {
    return await getSettings();
  } catch {
    console.error("Corvus: settings unavailable");
    const { defaultSettingsFromSiteContent } = await import("@/lib/content/defaults");
    return defaultSettingsFromSiteContent();
  }
}, ["corvus-contact-v5"], { revalidate: 3600 });
