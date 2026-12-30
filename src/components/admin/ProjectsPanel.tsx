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
  const [candidates, setCandidates] = useState<AdminProject[] | null>(null);
  const [notice, setNotice] = useState("");
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [unavailable, setUnavailable] = useState(false);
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
      setUnavailable(true);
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

  async function scan() {
    setIsSaving(true);
    setError(null);
    setNotice("");
    try {
      const response = await fetch("/api/admin/projects?recover=1", { cache: "no-store" });
      if (!response.ok) throw new Error();
      setCandidates(parseProjectsResponse(await response.json()));
    } catch {
      setError("Stockage inaccessible. Aucune image modifiée.");
    } finally {
      setIsSaving(false);
    }
  }

  async function publish(title: string, imageUrl: string) {
    const response = await fetch("/api/admin/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, imageUrl }),
    });
    if (!response.ok) throw new Error();
    const saved = parseProjectsResponse(await response.json());
    if (!saved.some(p => p.imageUrl === imageUrl)) throw new Error();
    setProjects(saved);
    setCandidates(items => items?.filter(p => p.imageUrl !== imageUrl) ?? null);
    setNotice("Réalisation enregistrée dans la galerie.");
  }

  async function restore(project: AdminProject) {
    const title = window.prompt("Titre de la réalisation à publier", project.title)?.trim();
    if (!title) return;
    setError(null);
    setNotice("");
    setIsSaving(true);
    try {
      await publish(title, project.imageUrl);
    } catch {
      setError("Publication non confirmée. Rechargez la galerie avant de réessayer.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAdd() {
    if (!pendingFile || !pendingTitle.trim()) return;

    setIsSaving(true);
    setNotice("");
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

      await publish(pendingTitle.trim(), blob.url);
      cancelPending();
    } catch {
      setError("Ajout non confirmé. Vérifiez la galerie et les images à récupérer avant de renvoyer le fichier.");
    } finally {
      setIsSaving(false);
      setUploadProgress(null);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Archiver cette réalisation ? Vous pourrez la restaurer.")) return;

    setNotice("");
    setDeletingId(id);
    setError(null);
    try {
      const response = await fetch(`/api/admin/projects/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      setProjects(parseProjectsResponse(await response.json()));
      setCandidates(null);
      setNotice("Image archivée. Vous pouvez la récupérer.");
    } catch {
      setError("La suppression a échoué.");
    } finally {
      setDeletingId(null);
    }
  }

  if (unavailable) {
    return (
      <div role="alert" className="grid gap-3 text-gold">
        <p>Galerie inaccessible. Les envois sont suspendus pour éviter une publication incomplète.</p>
        <p>Reconnectez-vous ou vérifiez le quota Vercel Blob avant de réessayer.</p>
        <button type="button" className="justify-self-start underline" onClick={() => window.location.reload()}>
          Recharger la galerie
        </button>
      </div>
    );
  }
  const busy = isSaving || isLoading || deletingId !== null;
  return (
    <div className="grid gap-6">
      <button type="button" className="justify-self-start text-cyan underline" disabled={busy}
        onClick={() => candidates ? setCandidates(null) : scan()}>
        {candidates ? "Fermer la récupération" : "Récupérer des images archivées ou non publiées"}
      </button>
      {notice && <p role="status" className="text-cyan">{notice}</p>}
      {candidates && (
        <div className="grid gap-3 sm:grid-cols-3">
          {!candidates.length && <p>Aucune image à récupérer.</p>}
          {candidates.map(p => (
            <button type="button" key={p.imageUrl} disabled={busy} onClick={() => restore(p)}
              className="border border-border p-3 text-left hover:border-cyan">
              {/* eslint-disable-next-line @next/next/no-img-element -- admin preview */}
              <img src={p.imageUrl} loading="lazy" alt={p.title || "Aperçu"} className="aspect-video w-full object-contain" />
              {p.title || new Date(p.createdAt).toLocaleDateString("fr-FR")} · Publier
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-4">
        <ImageDropzone onFile={handleFile} disabled={busy} />
        {pendingFile ? (
          <div className="grid gap-3 border border-border bg-background-soft p-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
            <label className="grid gap-2 text-sm text-text-secondary">
              Titre de la réalisation
              <input
                className="form-field"
                value={pendingTitle}
                onChange={(event) => setPendingTitle(event.target.value)}
                disabled={busy}
              />
            </label>
            <button
              type="button"
              onClick={handleAdd}
              disabled={busy || !pendingTitle.trim()}
              className="min-h-12 border border-cyan bg-cyan px-5 py-3 text-xs font-bold uppercase tracking-[0.22em] text-black transition hover:bg-cyan-bright disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? `Ajout ${uploadProgress ?? 0} %` : "Ajouter"}
            </button>
            <button
              type="button"
              onClick={cancelPending}
              disabled={busy}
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
                  disabled={busy}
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
