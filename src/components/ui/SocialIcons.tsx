// src/components/ui/SocialIcons.tsx
import Link from "next/link";
import type { ReactElement } from "react";

import { configuredSocials } from "@/lib/content/adapters";
import type { SiteSettings, SocialNetwork } from "@/types/admin";

const ICON_SIZE = 20;

const SOCIAL_LABELS: Record<SocialNetwork, string> = {
  instagram: "Instagram",
  linkedin: "LinkedIn",
  facebook: "Facebook",
  tiktok: "TikTok",
  x: "X",
};

const SOCIAL_ICONS: Record<SocialNetwork, (props: { size: number }) => ReactElement> = {
  instagram: ({ size }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="2.5" y="2.5" width="19" height="19" rx="5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" />
    </svg>
  ),
  linkedin: ({ size }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="2.5" y="2.5" width="19" height="19" rx="3" stroke="currentColor" strokeWidth="1.8" />
      <line x1="7" y1="10" x2="7" y2="17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="7" cy="6.6" r="1.2" fill="currentColor" />
      <path
        d="M11 17v-4.2c0-1.6 1-2.8 2.6-2.8 1.5 0 2.4 1 2.4 2.8V17"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line x1="11" y1="10" x2="11" y2="17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  facebook: ({ size }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M14.5 8.5h2V5.2h-2.4c-2.3 0-3.6 1.4-3.6 3.7v2.1H8.4v3.3h2.1V21h3.4v-6.7h2.3l.4-3.3h-2.7V9.1c0-.7.3-.6.6-.6Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  ),
  tiktok: ({ size }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M15 3v10.8a3.2 3.2 0 1 1-2.4-3.1"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15 3a4.6 4.6 0 0 0 4.5 4.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  x: ({ size }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
    </svg>
  ),
};

export function SocialIcons({ settings, className }: { settings: SiteSettings; className?: string }) {
  const socials = configuredSocials(settings);
  if (socials.length === 0) return null;

  return (
    <div className={className ?? "flex items-center gap-4"}>
      {socials.map(({ network, url }) => {
        const Icon = SOCIAL_ICONS[network];
        return (
          <Link
            key={network}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={SOCIAL_LABELS[network]}
            className="text-text-secondary transition hover:text-cyan"
          >
            <Icon size={ICON_SIZE} />
          </Link>
        );
      })}
    </div>
  );
}
