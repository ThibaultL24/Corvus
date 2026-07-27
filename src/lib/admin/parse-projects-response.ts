// src/lib/admin/parse-projects-response.ts
import type { AdminProject, ProjectsFile } from "@/types/admin";

export function parseProjectsResponse(data: ProjectsFile): AdminProject[] {
  return Array.isArray(data?.projects) ? data.projects : [];
}
