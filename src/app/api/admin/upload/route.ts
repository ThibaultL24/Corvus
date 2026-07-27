// src/app/api/admin/upload/route.ts
import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/require-admin";
import { uploadProjectImage } from "@/lib/content/blob-store";
import { validateImageFile } from "@/lib/upload/validate";

function temporaryId(filename: string): string {
  const basename = filename.replace(/\.[^.]+$/, "");
  return (
    basename
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 48) || "projet"
  );
}

export async function POST(request: Request): Promise<NextResponse> {
  const { error } = await requireAdmin();
  if (error) return error;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Le formulaire est invalide." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Aucun fichier image n’a été fourni." }, { status: 400 });
  }

  const validation = validateImageFile(file);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  try {
    const url = await uploadProjectImage(temporaryId(file.name), file);
    return NextResponse.json({ url });
  } catch {
    return NextResponse.json(
      { error: "Le stockage de l’image est temporairement indisponible." },
      { status: 503 },
    );
  }
}
