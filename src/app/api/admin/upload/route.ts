// src/app/api/admin/upload/route.ts
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/require-admin";
import { ALLOWED_IMAGE_TYPES, MAX_UPLOAD_BYTES } from "@/lib/upload/validate";

const PROJECT_IMAGE_PATH = /^projects\/[^/]+\.(?:jpe?g|png|webp)$/i;

export async function POST(request: Request): Promise<NextResponse> {
  const { error } = await requireAdmin();
  if (error) return error;

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      { error: "Le stockage de l’image est temporairement indisponible." },
      { status: 503 },
    );
  }

  try {
    const body = (await request.json()) as HandleUploadBody;
    const result = await handleUpload({
      request,
      body,
      onBeforeGenerateToken: async (pathname) => {
        if (!PROJECT_IMAGE_PATH.test(pathname)) {
          throw new Error("Le chemin de l’image est invalide.");
        }

        return {
          allowedContentTypes: [...ALLOWED_IMAGE_TYPES],
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
          addRandomSuffix: true,
          allowOverwrite: false,
        };
      },
    });

    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "La demande d’upload est invalide." }, { status: 400 });
  }
}
