// src/types/admin.ts
export interface AdminProject {
  id: string;
  title: string;
  imageUrl: string;
  createdAt: string;
}

export interface SiteSettings {
  email: string;
  address?: string;
  responseTime: string;
  socials: {
    instagram?: string;
    linkedin?: string;
    facebook?: string;
    tiktok?: string;
    x?: string;
  };
}

export interface ProjectsFile {
  projects: AdminProject[];
}

export type SocialNetwork = "instagram" | "linkedin" | "facebook" | "tiktok" | "x";
