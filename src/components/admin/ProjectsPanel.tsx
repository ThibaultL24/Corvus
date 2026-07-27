// src/components/admin/ProjectsPanel.tsx
"use client";

import { upload } from "@vercel/blob/client";
import { Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

import { parseProjectsResponse } from "@/lib/admin/parse-projects-response";
import type { AdminProject } from "@/types/admin";

import { ImageDropzone } from "./ImageDropzone";

function basenameOf(filename: string): string {
  return filename.replace(/\.[^.]+$/, "");
}

export function ProjectsPanel() {
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingTitle, setPendingTitle] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function loadProjects() {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/projects");
      if (!response.ok) throw new Error();
      setProjects(parseProjectsResponse(await response.json()));
    } catch {
      setError("Impossible de charger les réalisations.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadProjects();
  }, []);

  function handleFile(file: File) {
    setPendingFile(file);
    setPendingTitle(basenameOf(file.name));
    setError(null);
  }

  function cancelPending() {
    setPendingFile(null);
    setPendingTitle("");
  }

  async function handleAdd() {
    if (!pendingFile || !pendingTitle.trim()) return;

    setIsSaving(true);
    setUploadProgress(0);
    setError(null);
    try {
      const extension =
        pendingFile.type === "image/png" ? "png" : pendingFile.type === "image/webp" ? "webp" : "jpg";
      const blob = await upload(`projects/${crypto.randomUUID()}.${extension}`, pendingFile, {
        access: "public",
        handleUploadUrl: "/api/admin/upload",
        multipart: true,
        onUploadProgress: ({ percentage }) => setUploadProgress(Math.round(percentage)),
      });

      const createResponse = await fetch("/api/admin/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: pendingTitle.trim(), imageUrl: blob.url }),
      });
      if (!createResponse.ok) throw new Error();

      cancelPending();
      await loadProjects();
    } catch {
      setError("L’ajout de la réalisation a échoué.");
    } finally {
      setIsSaving(false);
      setUploadProgress(null);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Supprimer cette réalisation ?")) return;

    setDeletingId(id);
    setError(null);
    try {
      const response = await fetch(`/api/admin/projects/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      await loadProjects();
    } catch {
      setError("La suppression a échoué.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-4">
        <ImageDropzone onFile={handleFile} disabled={isSaving} />
        {pendingFile ? (
          <div className="grid gap-3 border border-border bg-background-soft p-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
            <label className="grid gap-2 text-sm text-text-secondary">
              Titre de la réalisation
              <input
                className="form-field"
                value={pendingTitle}
                onChange={(event) => setPendingTitle(event.target.value)}
                disabled={isSaving}
              />
            </label>
            <button
              type="button"
              onClick={handleAdd}
              disabled={isSaving || !pendingTitle.trim()}
              className="min-h-12 border border-cyan bg-cyan px-5 py-3 text-xs font-bold uppercase tracking-[0.22em] text-black transition hover:bg-cyan-bright disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? `Ajout ${uploadProgress ?? 0} %` : "Ajouter"}
            </button>
            <button
              type="button"
              onClick={cancelPending}
              disabled={isSaving}
              className="min-h-12 border border-border px-5 py-3 text-xs font-bold uppercase tracking-[0.22em] text-text-primary transition hover:border-cyan hover:text-cyan disabled:cursor-not-allowed disabled:opacity-60"
            >
              Annuler
            </button>
          </div>
        ) : null}
      </div>

      {error ? <p className="text-sm text-gold" role="alert">{error}</p> : null}

      {isLoading ? (
        <p className="text-sm text-text-secondary">Chargement des réalisations…</p>
      ) : projects.length === 0 ? (
        <p className="text-sm text-text-secondary">Aucune réalisation pour le moment.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <div key={project.id} className="group relative overflow-hidden border border-border bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element -- remote blob URLs without configured image domains */}
              <img src={project.imageUrl} alt={project.title} className="aspect-4/3 w-full object-cover" />
              <div className="flex items-center justify-between gap-3 border-t border-border bg-black/60 p-3">
                <span className="truncate text-sm text-text-primary">{project.title}</span>
                <button
                  type="button"
                  onClick={() => handleDelete(project.id)}
                  disabled={deletingId === project.id}
                  aria-label={`Supprimer ${project.title}`}
                  className="shrink-0 border border-border p-2 text-text-secondary transition hover:border-gold hover:text-gold disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
