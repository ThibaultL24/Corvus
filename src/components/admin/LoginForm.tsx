// src/components/admin/LoginForm.tsx
"use client";

import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const result = await signIn("credentials", { email, password, redirect: false });
      if (result?.error) {
        setError("Identifiants incorrects.");
        return;
      }

      router.push("/admin");
    } catch {
      setError("La connexion a échoué. Veuillez réessayer.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid w-full gap-5 border border-border bg-background-soft p-6 sm:p-8">
      <label className="grid gap-2 text-sm text-text-secondary">
        Email
        <input
          type="email"
          required
          autoComplete="email"
          className="form-field"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          disabled={isSubmitting}
        />
      </label>
      <label className="grid gap-2 text-sm text-text-secondary">
        Mot de passe
        <input
          type="password"
          required
          autoComplete="current-password"
          className="form-field"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          disabled={isSubmitting}
        />
      </label>
      {error ? <p className="text-sm text-gold" role="alert">{error}</p> : null}
      <button
        type="submit"
        disabled={isSubmitting}
        className="min-h-12 border border-cyan bg-cyan px-5 py-3 text-xs font-bold uppercase tracking-[0.22em] text-black transition hover:bg-cyan-bright focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
