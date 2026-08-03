// src/lib/content/adapters.ts
import type { Project } from "@/types/project";
import type { AdminProject, SiteSettings, SocialNetwork } from "@/types/admin";

const SOCIAL_ORDER: SocialNetwork[] = ["instagram", "linkedin", "facebook", "tiktok", "x"];

export function adminProjectToProject(project: AdminProject): Project {
  return {
    id: project.id,
    title: project.title,
    category: "Réseaux sociaux",
    image: project.imageUrl,
    alt: project.title,
    year: String(new Date(project.createdAt).getFullYear() || new Date().getFullYear()),
    format: "portrait",
    featured: false,
    description: "",
  };
}

export function configuredSocials(settings: SiteSettings): Array<{ network: SocialNetwork; url: string }> {
  return SOCIAL_ORDER.flatMap((network) => {
    const url = settings.socials[network]?.trim();
    return url ? [{ network, url }] : [];
  });
}
