// src/components/admin/ContactPanel.tsx
"use client";

import { useEffect, useState } from "react";

import type { SiteSettings, SocialNetwork } from "@/types/admin";

const SOCIAL_LABELS: Record<SocialNetwork, string> = {
  instagram: "Instagram",
  linkedin: "LinkedIn",
  facebook: "Facebook",
  tiktok: "TikTok",
  x: "X",
};

const EMPTY_SETTINGS: SiteSettings = {
  email: "",
  address: "",
  responseTime: "",
  socials: {},
};

export function ContactPanel() {
  const [settings, setSettings] = useState<SiteSettings>(EMPTY_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    async function loadSettings() {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/admin/settings");
        if (!response.ok) throw new Error();
        setVersion(response.headers.get("X-Version"));
        setSettings(await response.json());
      } catch {
        setError("Impossible de charger les coordonnées.");
      } finally {
        setIsLoading(false);
      }
    }

    loadSettings();
  }, []);

  function updateField<K extends keyof SiteSettings>(field: K, value: SiteSettings[K]) {
    setSaved(false);
    setSettings((current) => ({ ...current, [field]: value }));
  }

  function updateSocial(network: SocialNetwork, value: string) {
    setSaved(false);
    setSettings((current) => ({ ...current, socials: { ...current.socials, [network]: value } }));
  }

  async function handleSave() {
    if (!version) return;
    setIsSaving(true);
    setError(null);
    setSaved(false);
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json", "X-Version": version },
        body: JSON.stringify(settings),
      });
      if (response.status === 409) {
        setError("Coordonnées modifiées ailleurs. Copiez vos changements et rechargez la page.");
        return;
      }
      if (!response.ok) throw new Error();
      setVersion(response.headers.get("X-Version"));
      setSettings(await response.json());
      setSaved(true);
    } catch {
      setError("L’enregistrement des coordonnées a échoué.");
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) return <p className="text-sm text-text-secondary">Chargement des coordonnées…</p>;

  return (
    <div className="grid max-w-2xl gap-5 border border-border bg-background-soft p-6 sm:p-8">
      <label className="grid gap-2 text-sm text-text-secondary">
        Email
        <input
          type="email"
          className="form-field"
          value={settings.email}
          onChange={(event) => updateField("email", event.target.value)}
        />
      </label>
      <label className="grid gap-2 text-sm text-text-secondary">
        Adresse
        <input
          className="form-field"
          value={settings.address ?? ""}
          onChange={(event) => updateField("address", event.target.value)}
        />
      </label>
      <label className="grid gap-2 text-sm text-text-secondary">
        Délai de réponse
        <input
          className="form-field"
          value={settings.responseTime}
          onChange={(event) => updateField("responseTime", event.target.value)}
          placeholder="Ex : sous 48h"
        />
      </label>

      <fieldset className="grid gap-4 border border-border p-4">
        <legend className="px-2 text-xs uppercase tracking-[0.22em] text-cyan">Réseaux sociaux</legend>
        {(Object.keys(SOCIAL_LABELS) as SocialNetwork[]).map((network) => (
          <label key={network} className="grid gap-2 text-sm text-text-secondary">
            {SOCIAL_LABELS[network]}
            <input
              className="form-field"
              value={settings.socials[network] ?? ""}
              onChange={(event) => updateSocial(network, event.target.value)}
              placeholder="https://…"
            />
          </label>
        ))}
      </fieldset>

      {error ? <p className="text-sm text-gold" role="alert">{error}</p> : null}
      {saved ? <p className="text-sm text-cyan">Coordonnées enregistrées.</p> : null}

      <button
        type="button"
        onClick={handleSave}
        disabled={isSaving || !version}
        className="min-h-12 border border-cyan bg-cyan px-5 py-3 text-xs font-bold uppercase tracking-[0.22em] text-black transition hover:bg-cyan-bright disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSaving ? "Enregistrement…" : "Enregistrer"}
      </button>
    </div>
  );
}
