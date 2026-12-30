// src/lib/content/defaults.ts
import { projects } from "@/data/projects";
import { siteContent } from "@/data/site-content";
import type { AdminProject, SiteSettings } from "@/types/admin";

export function defaultSettingsFromSiteContent(): SiteSettings {
  return {
    email: siteContent.contact.email,
    responseTime: siteContent.contact.responseTime,
    socials: {
      instagram: siteContent.contact.instagramUrl || undefined,
      tiktok: "https://www.tiktok.com/@corvusstudio.fr",
      linkedin: "https://fr.linkedin.com/in/dylan-lacas-42a782426",
    },
  };
}

export function staticProjectsToAdmin(): AdminProject[] {
  return projects.map((project) => ({
    id: project.id,
    title: project.title,
    imageUrl: project.image,
    createdAt: `${project.year}-01-01T00:00:00.000Z`,
  }));
}
