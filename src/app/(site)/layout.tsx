// src/app/(site)/layout.tsx
import type { ReactNode } from "react";

import { Header } from "@/components/layout/Header";
import { CyanStarfield } from "@/components/ui/CyanStarfield";

export default function SiteLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <CyanStarfield />
      <Header />
      {children}
    </>
  );
}
