// src/app/admin/login/page.tsx
import { LoginForm } from "@/components/admin/LoginForm";

export default function AdminLoginPage() {
  return (
    <section className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-8 px-6 py-16">
      <h1 className="font-display text-5xl uppercase tracking-wide">Connexion</h1>
      <LoginForm />
    </section>
  );
}
