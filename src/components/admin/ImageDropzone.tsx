// src/components/admin/ImageDropzone.tsx
"use client";

import { UploadCloud } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";

import { validateImageFile } from "@/lib/upload/validate";
import { cn } from "@/lib/utils";

interface ImageDropzoneProps {
  onFile: (file: File) => void;
  disabled?: boolean;
}

export function ImageDropzone({ onFile, disabled = false }: ImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function selectFile(file: File) {
    const validation = validateImageFile(file);
    if (!validation.ok) {
      setError(validation.error);
      return;
    }

    setError(null);
    onFile(file);
  }

  function openFilePicker() {
    if (!disabled) inputRef.current?.click();
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!disabled) setIsDragging(true);
  }

  function handleDragLeave() {
    setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;

    const file = event.dataTransfer.files[0];
    if (file) selectFile(file);
  }

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled}
      onClick={openFilePicker}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") openFilePicker();
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        "flex min-h-40 cursor-pointer flex-col items-center justify-center gap-3 border border-dashed border-border bg-background-soft px-6 py-8 text-center transition",
        isDragging && "border-cyan bg-cyan/5",
        disabled && "cursor-not-allowed opacity-60",
      )}
    >
      <UploadCloud className="text-cyan" aria-hidden="true" />
      <p className="text-sm text-text-secondary">
        Glissez-déposez une image, ou <span className="text-cyan">cliquez pour parcourir</span>
      </p>
      <p className="text-xs uppercase tracking-[0.16em] text-text-secondary">JPG, PNG ou WEBP — 15 Mo max</p>
      {error ? <p className="text-sm text-gold" role="alert">{error}</p> : null}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        disabled={disabled}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) selectFile(file);
          event.target.value = "";
        }}
      />
    </div>
  );
}
