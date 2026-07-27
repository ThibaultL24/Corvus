// src/app/api/admin/projects/[id]/route.ts
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/require-admin";
import { removeProject } from "@/lib/content/blob-store";

interface DeleteProjectContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(
  _request: Request,
  context: DeleteProjectContext,
): Promise<NextResponse> {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "L’identifiant du projet est requis." }, { status: 400 });
  }

  try {
    const projects = await removeProject(id);
    revalidatePath("/");
    return NextResponse.json(projects);
  } catch {
    return NextResponse.json(
      { error: "Le stockage des projets est temporairement indisponible." },
      { status: 503 },
    );
  }
}
