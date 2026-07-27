// src/app/admin/(protected)/layout.tsx
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { auth } from "@/auth";

export default async function ProtectedAdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  const session = await auth();

  if (!session?.user) redirect("/admin/login");

  return children;
}
