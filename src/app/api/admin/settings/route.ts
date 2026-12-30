// src/app/api/admin/settings/route.ts
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/require-admin";
import { settingsSnapshot, putSettings, ContentConflict } from "@/lib/content/blob-store";
import type { SiteSettings, SocialNetwork } from "@/types/admin";

const SOCIAL_NETWORKS: SocialNetwork[] = ["instagram", "linkedin", "facebook", "tiktok", "x"];
const STORAGE_ERROR = "Le stockage de configuration est temporairement indisponible.";
const HTTP_URL_PATTERN = /^https?:\/\//i;

function storageUnavailable(): NextResponse {
  return NextResponse.json({ error: STORAGE_ERROR }, { status: 503 });
}

function parseSettings(value: unknown): SiteSettings | null {
  if (!value || typeof value !== "object") return null;

  const input = value as Record<string, unknown>;
  const email = typeof input.email === "string" ? input.email.trim() : "";
  const responseTime = typeof input.responseTime === "string" ? input.responseTime.trim() : "";
  if (!email || !responseTime) return null;

  const rawSocials =
    input.socials && typeof input.socials === "object"
      ? (input.socials as Record<string, unknown>)
      : {};
  const socials: SiteSettings["socials"] = {};

  for (const network of SOCIAL_NETWORKS) {
    const url = rawSocials[network];
    if (typeof url === "string" && url.trim() && HTTP_URL_PATTERN.test(url.trim())) {
      socials[network] = url.trim();
    }
  }

  const address = typeof input.address === "string" ? input.address.trim() : "";
  return {
    email,
    ...(address ? { address } : {}),
    responseTime,
    socials,
  };
}

export async function GET(): Promise<NextResponse> {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const { data, version } = await settingsSnapshot();
    return NextResponse.json(data, { headers: { "X-Version": version } });
  } catch {
    return storageUnavailable();
  }
}

export async function PUT(request: Request): Promise<NextResponse> {
  const { error } = await requireAdmin();
  if (error) return error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Le corps de la requête est invalide." }, { status: 400 });
  }

  const settings = parseSettings(body);
  if (!settings) {
    return NextResponse.json(
      { error: "L’adresse e-mail et le délai de réponse sont requis." },
      { status: 400 },
    );
  }

  try {
    const version = await putSettings(settings, request.headers.get("X-Version"));
    revalidatePath("/");
    return NextResponse.json(settings, { headers: { "X-Version": version } });
  } catch (error) {
    if (error instanceof ContentConflict) return NextResponse.json({ error: "Version obsolète" }, { status: 409 });
    return storageUnavailable();
  }
}
