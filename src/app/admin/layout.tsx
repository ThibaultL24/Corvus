// src/app/admin/layout.tsx
import type { ReactNode } from "react";

export default function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <main className="min-h-screen bg-[#050505] text-white">{children}</main>;
}
