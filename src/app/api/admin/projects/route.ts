// src/app/api/admin/projects/route.ts
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/require-admin";
import { addProject, ensureProjectsSeeded, recoverable, verifyImage } from "@/lib/content/blob-store";
import type { AdminProject } from "@/types/admin";

const STORAGE_ERROR = "Le stockage des projets est temporairement indisponible.";

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 48) || "projet"
  );
}

function storageUnavailable(): NextResponse {
  console.error("Corvus: project storage request failed");
  return NextResponse.json({ error: STORAGE_ERROR }, { status: 503 });
}

export async function GET(request: Request): Promise<NextResponse> {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    if (new URL(request.url).searchParams.has("recover")) {
      return NextResponse.json({ projects: await recoverable() });
    }
    return NextResponse.json(await ensureProjectsSeeded());
  } catch {
    return storageUnavailable();
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  const { error } = await requireAdmin();
  if (error) return error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Le corps de la requête est invalide." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Le titre et l’image sont requis." }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const imageUrl = typeof input.imageUrl === "string" ? input.imageUrl.trim() : "";
  if (!title || !imageUrl) {
    return NextResponse.json({ error: "Le titre et l’image sont requis." }, { status: 400 });
  }

  const project: AdminProject = {
    id: `${slugify(title)}-${randomUUID().slice(0, 8)}`,
    title,
    imageUrl,
    createdAt: new Date().toISOString(),
  };

  try {
    await verifyImage(imageUrl);
    const projects = await addProject(project);
    revalidatePath("/");
    return NextResponse.json(projects, { status: 201 });
  } catch {
    return storageUnavailable();
  }
}
