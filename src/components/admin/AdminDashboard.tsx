// src/components/admin/AdminDashboard.tsx
"use client";

import { signOut } from "next-auth/react";
import { useState } from "react";

import { cn } from "@/lib/utils";

import { ContactPanel } from "./ContactPanel";
import { ProjectsPanel } from "./ProjectsPanel";

type Tab = "projects" | "contact";

const TABS: Array<{ id: Tab; label: string }> = [
  { id: "projects", label: "Réalisations" },
  { id: "contact", label: "Contact" },
];

export function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<Tab>("projects");

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 sm:py-16">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <h1 className="font-display text-5xl uppercase tracking-wide">Administration</h1>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/admin/login" })}
          className="border border-border px-5 py-3 text-xs font-bold uppercase tracking-[0.22em] text-text-primary transition hover:border-cyan hover:text-cyan"
        >
          Déconnexion
        </button>
      </div>

      <nav className="mt-8 flex gap-2 border-b border-border" role="tablist">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "border-b-2 px-4 py-3 text-xs font-bold uppercase tracking-[0.22em] transition",
              activeTab === tab.id
                ? "border-cyan text-cyan"
                : "border-transparent text-text-secondary hover:text-text-primary",
            )}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <div className="mt-8">
        {activeTab === "projects" ? <ProjectsPanel /> : <ContactPanel />}
      </div>
    </div>
  );
}
