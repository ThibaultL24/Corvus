// src/app/(site)/page.tsx
import { Footer } from "@/components/layout/Footer";
import { About } from "@/components/sections/About";
import { Contact } from "@/components/sections/Contact";
import { CreativeFields } from "@/components/sections/CreativeFields";
import { Hero } from "@/components/sections/Hero";
import { PortfolioGallery } from "@/components/sections/PortfolioGallery";
import { Pricing } from "@/components/sections/Pricing";
import { Recommendations } from "@/components/sections/Recommendations";
import { getPublicProjects, getPublicSettings } from "@/lib/content/get-public-content";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [projects, settings] = await Promise.all([getPublicProjects(), getPublicSettings()]);

  return (
    <main>
      <Hero projects={projects} />
      <Recommendations />
      <PortfolioGallery projects={projects} />
      <Pricing />
      <CreativeFields />
      <About />
      <Contact settings={settings} />
      <Footer settings={settings} />
    </main>
  );
}
