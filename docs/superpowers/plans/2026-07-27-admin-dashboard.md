# Admin Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a minimal `/admin` dashboard so Dylan can add/delete portfolio images (DnD + file picker) and edit contact + social URLs, with public social icons, backed by Auth.js Credentials and Vercel Blob.

**Architecture:** Auth.js (credentials, single admin via env) protects `/admin` and `/api/admin/*`. Content lives in Vercel Blob as `content/projects.json` and `content/settings.json`; images upload to `projects/<id>.<ext>`. Public pages read Blob with fallback to `src/data/*`. Admin UI is a separate route tree without the public Header.

**Tech Stack:** Next.js 15 App Router, Auth.js (`next-auth@5`), `@vercel/blob`, `bcryptjs`, Vitest (unit tests for pure helpers), Lucide + inline SVG social icons, Tailwind (existing Corvus dark theme).

## Global Constraints

- Scope MVP only: projects CRUD (add/delete) + settings (email, address, responseTime, socials). No hero/about/pricing CMS.
- Socials: Instagram, LinkedIn, Facebook, TikTok — empty URL ⇒ hidden on public site.
- Upload: jpeg/png/webp only, max 5 MB; DnD + file picker.
- One admin: `ADMIN_EMAIL` + `ADMIN_PASSWORD_HASH` (bcrypt); no public signup.
- French UI copy for admin screens.
- Code files start with a one-line path comment; ES modules; named exports for components.
- Spec: `docs/superpowers/specs/2026-07-27-admin-dashboard-design.md`

## File map

| Path | Responsibility |
| --- | --- |
| `src/types/admin.ts` | `AdminProject`, `SiteSettings`, Blob JSON shapes |
| `src/lib/content/defaults.ts` | Fallback settings/projects from static data |
| `src/lib/content/adapters.ts` | `adminProjectToProject`, social helpers |
| `src/lib/content/blob-store.ts` | Read/write Blob JSON + upload/delete images |
| `src/lib/auth/password.ts` | `verifyPassword` |
| `src/lib/upload/validate.ts` | MIME + size validation |
| `src/auth.ts` | Auth.js config (Credentials) |
| `src/middleware.ts` | Protect `/admin` (except login) |
| `src/app/api/auth/[...nextauth]/route.ts` | Auth route handlers |
| `src/app/api/admin/settings/route.ts` | GET/PUT settings |
| `src/app/api/admin/projects/route.ts` | GET/POST projects |
| `src/app/api/admin/projects/[id]/route.ts` | DELETE project |
| `src/app/api/admin/upload/route.ts` | POST image → Blob |
| `src/app/(site)/layout.tsx` | Public layout (Header + starfield) |
| `src/app/(site)/page.tsx` | Home (moved from `src/app/page.tsx`) |
| `src/app/layout.tsx` | Root html/body/fonts/metadata only |
| `src/app/admin/layout.tsx` | Admin shell (no public Header) |
| `src/app/admin/login/page.tsx` | Login form |
| `src/app/admin/page.tsx` | Dashboard tabs |
| `src/components/admin/*` | LoginForm, ProjectsPanel, ContactPanel, Dropzone |
| `src/components/ui/SocialIcons.tsx` | Icon links for public Contact/Footer |
| `src/lib/content/get-public-content.ts` | Server helpers for home page |
| `next.config.mjs` | Allow Blob image host |
| `.env.example` | Document required env vars |
| `vitest.config.ts` + `src/**/*.test.ts` | Unit tests |

---

### Task 1: Types, defaults, adapters + Vitest

**Files:**
- Create: `vitest.config.ts`
- Create: `src/types/admin.ts`
- Create: `src/lib/content/defaults.ts`
- Create: `src/lib/content/adapters.ts`
- Create: `src/lib/content/adapters.test.ts`
- Modify: `package.json` (add `vitest`, script `test`)

**Interfaces:**
- Produces: `AdminProject`, `SiteSettings`, `ProjectsFile`, `adminProjectToProject(p: AdminProject): Project`, `defaultSettingsFromSiteContent(): SiteSettings`, `staticProjectsToAdmin(): AdminProject[]`, `configuredSocials(settings): Array<{ network; url }>`

- [ ] **Step 1: Add Vitest**

```bash
cd /root/Corvus && npm install -D vitest
```

Add to `package.json` scripts: `"test": "vitest run"`.

Create `vitest.config.ts`:

```ts
// vitest.config.ts
import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { environment: "node" },
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
});
```

- [ ] **Step 2: Write failing adapter test**

```ts
// src/lib/content/adapters.test.ts
import { describe, expect, it } from "vitest";
import { adminProjectToProject, configuredSocials } from "./adapters";
import type { AdminProject, SiteSettings } from "@/types/admin";

describe("adminProjectToProject", () => {
  it("maps Blob project to gallery Project shape", () => {
    const input: AdminProject = {
      id: "venum-mma",
      title: "Venum",
      imageUrl: "https://example.blob.vercel-storage.com/projects/venum.png",
      createdAt: "2026-07-27T10:00:00.000Z",
    };
    const result = adminProjectToProject(input);
    expect(result.id).toBe("venum-mma");
    expect(result.title).toBe("Venum");
    expect(result.image).toBe(input.imageUrl);
    expect(result.alt).toBe("Venum");
  });
});

describe("configuredSocials", () => {
  it("omits empty social URLs", () => {
    const settings: SiteSettings = {
      email: "a@b.c",
      responseTime: "24h",
      socials: { instagram: "https://instagram.com/x", linkedin: "", facebook: undefined },
    };
    expect(configuredSocials(settings)).toEqual([
      { network: "instagram", url: "https://instagram.com/x" },
    ]);
  });
});
```

- [ ] **Step 3: Run test — expect FAIL**

```bash
cd /root/Corvus && npm test -- src/lib/content/adapters.test.ts
```

Expected: FAIL (module not found / exports missing).

- [ ] **Step 4: Implement types + adapters + defaults**

```ts
// src/types/admin.ts
export interface AdminProject {
  id: string;
  title: string;
  imageUrl: string;
  createdAt: string;
}

export interface SiteSettings {
  email: string;
  address?: string;
  responseTime: string;
  socials: {
    instagram?: string;
    linkedin?: string;
    facebook?: string;
    tiktok?: string;
  };
}

export interface ProjectsFile {
  projects: AdminProject[];
}

export type SocialNetwork = "instagram" | "linkedin" | "facebook" | "tiktok";
```

```ts
// src/lib/content/adapters.ts
import type { Project } from "@/types/project";
import type { AdminProject, SiteSettings, SocialNetwork } from "@/types/admin";

const SOCIAL_ORDER: SocialNetwork[] = ["instagram", "linkedin", "facebook", "tiktok"];

export function adminProjectToProject(project: AdminProject): Project {
  return {
    id: project.id,
    title: project.title,
    category: "Réseaux sociaux",
    image: project.imageUrl,
    alt: project.title,
    year: String(new Date(project.createdAt).getFullYear() || new Date().getFullYear()),
    format: "portrait",
    featured: false,
    description: "",
  };
}

export function configuredSocials(settings: SiteSettings): Array<{ network: SocialNetwork; url: string }> {
  return SOCIAL_ORDER.flatMap((network) => {
    const url = settings.socials[network]?.trim();
    return url ? [{ network, url }] : [];
  });
}
```

```ts
// src/lib/content/defaults.ts
import { projects } from "@/data/projects";
import { siteContent } from "@/data/site-content";
import type { AdminProject, SiteSettings } from "@/types/admin";

export function defaultSettingsFromSiteContent(): SiteSettings {
  return {
    email: siteContent.contact.email,
    responseTime: siteContent.contact.responseTime,
    socials: {
      instagram: siteContent.contact.instagramUrl || undefined,
    },
  };
}

export function staticProjectsToAdmin(): AdminProject[] {
  return projects.map((project) => ({
    id: project.id,
    title: project.title,
    imageUrl: project.image,
    createdAt: `${project.year}-01-01T00:00:00.000Z`,
  }));
}
```

- [ ] **Step 5: Run tests — expect PASS**

```bash
cd /root/Corvus && npm test -- src/lib/content/adapters.test.ts
```

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json vitest.config.ts src/types/admin.ts src/lib/content/
git commit -m "feat: add admin content types and adapters"
```

---

### Task 2: Upload validation helper

**Files:**
- Create: `src/lib/upload/validate.ts`
- Create: `src/lib/upload/validate.test.ts`

**Interfaces:**
- Produces: `MAX_UPLOAD_BYTES = 5 * 1024 * 1024`, `ALLOWED_IMAGE_TYPES`, `validateImageFile(file: { type: string; size: number }): { ok: true } | { ok: false; error: string }`

- [ ] **Step 1: Write failing test**

```ts
// src/lib/upload/validate.test.ts
import { describe, expect, it } from "vitest";
import { validateImageFile } from "./validate";

describe("validateImageFile", () => {
  it("accepts png under 5MB", () => {
    expect(validateImageFile({ type: "image/png", size: 1000 })).toEqual({ ok: true });
  });
  it("rejects pdf", () => {
    expect(validateImageFile({ type: "application/pdf", size: 1000 }).ok).toBe(false);
  });
  it("rejects oversized file", () => {
    expect(validateImageFile({ type: "image/jpeg", size: 6 * 1024 * 1024 }).ok).toBe(false);
  });
});
```

- [ ] **Step 2: Run — expect FAIL**

```bash
cd /root/Corvus && npm test -- src/lib/upload/validate.test.ts
```

- [ ] **Step 3: Implement**

```ts
// src/lib/upload/validate.ts
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export function validateImageFile(file: { type: string; size: number }): { ok: true } | { ok: false; error: string } {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
    return { ok: false, error: "Formats acceptés : JPG, PNG, WEBP." };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, error: "Fichier trop volumineux (max 5 Mo)." };
  }
  return { ok: true };
}
```

- [ ] **Step 4: Run — expect PASS**, then commit

```bash
git add src/lib/upload/
git commit -m "feat: add image upload validation"
```

---

### Task 3: Blob content store

**Files:**
- Create: `src/lib/content/blob-store.ts`

**Interfaces:**
- Consumes: `AdminProject`, `SiteSettings`, `ProjectsFile`, defaults helpers, `@vercel/blob`
- Produces: `getProjectsFile()`, `putProjectsFile(data)`, `getSettings()`, `putSettings(data)`, `uploadProjectImage(id, file)`, `deleteBlobIfRemote(url)`, `ensureProjectsSeeded()`, `ensureSettingsSeeded()`

- [ ] **Step 1: Install Blob SDK**

```bash
cd /root/Corvus && npm install @vercel/blob
```

- [ ] **Step 2: Implement store**

Use pathname `content/projects.json` and `content/settings.json`. On read miss (404 / not found), return defaults — do **not** write until admin save or `ensure*Seeded` from admin GET.

```ts
// src/lib/content/blob-store.ts
import { del, list, put } from "@vercel/blob";

import { defaultSettingsFromSiteContent, staticProjectsToAdmin } from "@/lib/content/defaults";
import type { AdminProject, ProjectsFile, SiteSettings } from "@/types/admin";

const PROJECTS_PATH = "content/projects.json";
const SETTINGS_PATH = "content/settings.json";

async function readJsonBlob<T>(pathname: string): Promise<T | null> {
  const { blobs } = await list({ prefix: pathname });
  const match = blobs.find((b) => b.pathname === pathname);
  if (!match) return null;
  const res = await fetch(match.url, { cache: "no-store" });
  if (!res.ok) return null;
  return (await res.json()) as T;
}

export async function getProjectsFile(): Promise<ProjectsFile> {
  const data = await readJsonBlob<ProjectsFile>(PROJECTS_PATH);
  if (data?.projects) return data;
  return { projects: staticProjectsToAdmin() };
}

export async function putProjectsFile(data: ProjectsFile): Promise<void> {
  await put(PROJECTS_PATH, JSON.stringify(data, null, 2), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}

export async function getSettings(): Promise<SiteSettings> {
  const data = await readJsonBlob<SiteSettings>(SETTINGS_PATH);
  return data ?? defaultSettingsFromSiteContent();
}

export async function putSettings(data: SiteSettings): Promise<void> {
  await put(SETTINGS_PATH, JSON.stringify(data, null, 2), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}

export async function ensureProjectsSeeded(): Promise<ProjectsFile> {
  const existing = await readJsonBlob<ProjectsFile>(PROJECTS_PATH);
  if (existing?.projects) return existing;
  const seeded = { projects: staticProjectsToAdmin() };
  await putProjectsFile(seeded);
  return seeded;
}

export async function ensureSettingsSeeded(): Promise<SiteSettings> {
  const existing = await readJsonBlob<SiteSettings>(SETTINGS_PATH);
  if (existing) return existing;
  const seeded = defaultSettingsFromSiteContent();
  await putSettings(seeded);
  return seeded;
}

export async function uploadProjectImage(id: string, file: File): Promise<string> {
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const pathname = `projects/${id}.${ext}`;
  const blob = await put(pathname, file, {
    access: "public",
    contentType: file.type,
    addRandomSuffix: false,
    allowOverwrite: true,
  });
  return blob.url;
}

export function isVercelBlobUrl(url: string): boolean {
  return url.includes(".blob.vercel-storage.com");
}

export async function deleteBlobIfRemote(url: string): Promise<void> {
  if (!isVercelBlobUrl(url)) return;
  await del(url);
}

export async function addProject(project: AdminProject): Promise<ProjectsFile> {
  const file = await ensureProjectsSeeded();
  const next = { projects: [project, ...file.projects.filter((p) => p.id !== project.id)] };
  await putProjectsFile(next);
  return next;
}

export async function removeProject(id: string): Promise<ProjectsFile> {
  const file = await ensureProjectsSeeded();
  const target = file.projects.find((p) => p.id === id);
  if (target) await deleteBlobIfRemote(target.imageUrl);
  const next = { projects: file.projects.filter((p) => p.id !== id) };
  await putProjectsFile(next);
  return next;
}
```

**Note:** If `BLOB_READ_WRITE_TOKEN` is missing locally, wrap reads to catch and return defaults so `npm run build` still works; admin APIs must return 503 with a clear message.

- [ ] **Step 3: Typecheck**

```bash
cd /root/Corvus && npm run typecheck
```

Expected: PASS (or only unrelated errors).

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json src/lib/content/blob-store.ts
git commit -m "feat: add Vercel Blob content store"
```

---

### Task 4: Auth.js credentials + middleware

**Files:**
- Create: `src/lib/auth/password.ts`
- Create: `src/lib/auth/password.test.ts`
- Create: `src/auth.ts`
- Create: `src/app/api/auth/[...nextauth]/route.ts`
- Create: `src/middleware.ts`
- Create: `.env.example`
- Modify: `package.json` (add `next-auth@beta` or v5, `bcryptjs`, `@types/bcryptjs`)

**Interfaces:**
- Consumes: `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `AUTH_SECRET`
- Produces: `auth`, `handlers`, `signIn`, `signOut`, `verifyPassword(plain, hash)`

- [ ] **Step 1: Install deps**

```bash
cd /root/Corvus && npm install next-auth@beta bcryptjs && npm install -D @types/bcryptjs
```

- [ ] **Step 2: Password helper + test**

```ts
// src/lib/auth/password.ts
import bcrypt from "bcryptjs";

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}
```

Test with a known hash generated in the test file via `hashPassword("secret")` then `verifyPassword`.

- [ ] **Step 3: Auth config**

```ts
// src/auth.ts
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

import { verifyPassword } from "@/lib/auth/password";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        const email = String(credentials?.email ?? "").toLowerCase().trim();
        const password = String(credentials?.password ?? "");
        const adminEmail = (process.env.ADMIN_EMAIL ?? "").toLowerCase().trim();
        const hash = process.env.ADMIN_PASSWORD_HASH ?? "";
        if (!email || !password || !adminEmail || !hash) return null;
        if (email !== adminEmail) return null;
        const valid = await verifyPassword(password, hash);
        if (!valid) return null;
        return { id: "admin", email: adminEmail, name: "Admin" };
      },
    }),
  ],
  pages: { signIn: "/admin/login" },
  session: { strategy: "jwt" },
  trustHost: true,
  callbacks: {
    authorized({ auth, request }) {
      const path = request.nextUrl.pathname;
      if (path.startsWith("/admin/login")) return true;
      if (path.startsWith("/admin") || path.startsWith("/api/admin")) return !!auth;
      return true;
    },
  },
});
```

```ts
// src/app/api/auth/[...nextauth]/route.ts
import { handlers } from "@/auth";

export const { GET, POST } = handlers;
```

```ts
// src/middleware.ts
export { auth as middleware } from "@/auth";

export const config = {
  matcher: ["/admin", "/admin/((?!login).*)", "/api/admin/:path*"],
};
```

- [ ] **Step 4: `.env.example`**

```env
AUTH_SECRET=
ADMIN_EMAIL=corvusstudio.pro@gmail.com
ADMIN_PASSWORD_HASH=
BLOB_READ_WRITE_TOKEN=
NEXTAUTH_URL=http://localhost:3000
NEXT_PUBLIC_SITE_URL=https://corvus-studio.fr
```

Document hash generation:

```
# node -e "require('bcryptjs').hash('YOUR_PASSWORD',12).then(console.log)"
```

- [ ] **Step 5: Run tests + typecheck, commit**

```bash
cd /root/Corvus && npm test && npm run typecheck
git add src/auth.ts src/middleware.ts src/lib/auth src/app/api/auth .env.example package.json package-lock.json
git commit -m "feat: add Auth.js credentials for admin"
```

---

### Task 5: Admin API routes

**Files:**
- Create: `src/lib/auth/require-admin.ts`
- Create: `src/app/api/admin/settings/route.ts`
- Create: `src/app/api/admin/projects/route.ts`
- Create: `src/app/api/admin/projects/[id]/route.ts`
- Create: `src/app/api/admin/upload/route.ts`

**Interfaces:**
- Consumes: `auth()`, blob-store, `validateImageFile`
- Produces: JSON APIs per spec

- [ ] **Step 1: Session guard**

```ts
// src/lib/auth/require-admin.ts
import { NextResponse } from "next/server";

import { auth } from "@/auth";

export async function requireAdmin() {
  const session = await auth();
  if (!session?.user) {
    return { session: null, error: NextResponse.json({ error: "Non autorisé" }, { status: 401 }) };
  }
  return { session, error: null };
}
```

- [ ] **Step 2: Settings route**

- `GET`: `ensureSettingsSeeded()` → JSON
- `PUT`: parse body as `SiteSettings` (require `email`, `responseTime`; trim socials) → `putSettings` → JSON

- [ ] **Step 3: Projects routes**

- `GET /api/admin/projects`: `ensureProjectsSeeded()`
- `POST /api/admin/projects`: body `{ title, imageUrl }` → create `id` via slugify(title)+short suffix, `createdAt: new Date().toISOString()`, `addProject`
- `DELETE /api/admin/projects/[id]`: `removeProject(id)`

Slug helper:

```ts
function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 48) || "projet";
}
```

- [ ] **Step 4: Upload route**

`POST` multipart `file` field → `validateImageFile` → temp id from filename → `uploadProjectImage` → `{ url }`.

- [ ] **Step 5: Typecheck + commit**

```bash
git add src/lib/auth/require-admin.ts src/app/api/admin
git commit -m "feat: add admin settings projects and upload APIs"
```

---

### Task 6: Route groups — public vs admin layouts

**Files:**
- Modify: `src/app/layout.tsx` (remove Header/CyanStarfield from root)
- Create: `src/app/(site)/layout.tsx`
- Create: `src/app/(site)/page.tsx` (move from `src/app/page.tsx`)
- Delete: `src/app/page.tsx`
- Create: `src/app/admin/layout.tsx`
- Create: `src/app/admin/login/page.tsx` (stub OK; form in Task 7)
- Create: `src/app/admin/page.tsx` (stub)

- [ ] **Step 1: Split layouts**

Root keeps fonts + metadata + `{children}` only.

`(site)/layout.tsx` renders `CyanStarfield` + `Header` + children.

`admin/layout.tsx`: dark minimal shell, no public Header; if path is login, just children; else check `auth()` and `redirect("/admin/login")`.

Keep `robots.ts` / `sitemap.ts` at `src/app/`.

- [ ] **Step 2: Verify typecheck**

```bash
cd /root/Corvus && npm run typecheck
```

- [ ] **Step 3: Commit**

```bash
git add src/app
git commit -m "refactor: split site and admin route layouts"
```

---

### Task 7: Admin login + dashboard UI

**Files:**
- Create: `src/components/admin/LoginForm.tsx`
- Create: `src/components/admin/ProjectsPanel.tsx`
- Create: `src/components/admin/ContactPanel.tsx`
- Create: `src/components/admin/ImageDropzone.tsx`
- Create: `src/components/admin/AdminDashboard.tsx`
- Modify: `src/app/admin/login/page.tsx`
- Modify: `src/app/admin/page.tsx`

**Interfaces:**
- Consumes: admin APIs, `signIn("credentials", ...)`
- Produces: working admin UX

- [ ] **Step 1: LoginForm**

Client component: email/password → `signIn("credentials", { email, password, redirect: false })` → on success `router.push("/admin")` / on error show « Identifiants incorrects ».

Style: Corvus dark, cyan accents, `form-field` classes if available.

- [ ] **Step 2: ImageDropzone**

Props: `onFile(file: File): void`, `disabled?: boolean`.

- Drag over highlight
- Hidden `<input type="file" accept="image/jpeg,image/png,image/webp">`
- Click opens picker
- On drop/select call `onFile`

- [ ] **Step 3: ProjectsPanel**

- Fetch `GET /api/admin/projects` on mount
- Grid: thumbnail, title, delete button with `confirm`
- Dropzone → pending file → title input (default basename) → « Ajouter » → `POST /api/admin/upload` then `POST /api/admin/projects` → refresh list

- [ ] **Step 4: ContactPanel**

- Load `GET /api/admin/settings`
- Fields: email, address, responseTime, socials.instagram/linkedin/facebook/tiktok
- Save → `PUT /api/admin/settings`

- [ ] **Step 5: AdminDashboard**

Tabs « Réalisations » | « Contact » + logout via `signOut({ callbackUrl: "/admin/login" })`.

- [ ] **Step 6: Wire pages**

`login/page.tsx` → `<LoginForm />`
`admin/page.tsx` → `<AdminDashboard />`

- [ ] **Step 7: Commit**

```bash
git add src/components/admin src/app/admin
git commit -m "feat: add admin login and dashboard UI"
```

---

### Task 8: Public content + social icons

**Files:**
- Create: `src/lib/content/get-public-content.ts`
- Create: `src/components/ui/SocialIcons.tsx`
- Modify: `src/components/sections/PortfolioGallery.tsx` (accept `projects` prop)
- Modify: `src/components/sections/Contact.tsx` (accept `settings`)
- Modify: `src/components/layout/Footer.tsx`
- Modify: `src/components/sections/ProjectMarquee.tsx` if it imports static projects
- Modify: `src/app/(site)/page.tsx` (async server fetch)
- Modify: `next.config.mjs` (remotePatterns for Blob)

**Interfaces:**
- Consumes: `getProjectsFile`, `getSettings`, `adminProjectToProject`, `configuredSocials`
- Produces: public gallery + social icon row

- [ ] **Step 1: Public content helpers**

```ts
// src/lib/content/get-public-content.ts
import { adminProjectToProject } from "@/lib/content/adapters";
import { getProjectsFile, getSettings } from "@/lib/content/blob-store";
import type { SiteSettings } from "@/types/admin";
import type { Project } from "@/types/project";

export async function getPublicProjects(): Promise<Project[]> {
  try {
    const file = await getProjectsFile();
    return file.projects.map(adminProjectToProject);
  } catch {
    const { staticProjectsToAdmin } = await import("@/lib/content/defaults");
    return staticProjectsToAdmin().map(adminProjectToProject);
  }
}

export async function getPublicSettings(): Promise<SiteSettings> {
  try {
    return await getSettings();
  } catch {
    const { defaultSettingsFromSiteContent } = await import("@/lib/content/defaults");
    return defaultSettingsFromSiteContent();
  }
}
```

- [ ] **Step 2: SocialIcons**

Inline SVGs (20–24px) for instagram/linkedin/facebook/tiktok; map `configuredSocials(settings)`; `aria-label`; cyan hover.

- [ ] **Step 3: Wire Contact + Footer**

Show email, optional address, responseTime, `<SocialIcons settings={settings} />`.

- [ ] **Step 4: PortfolioGallery props**

```ts
export function PortfolioGallery({ projects }: { projects: Project[] }) { ... }
```

Same for Marquee if needed: pass projects from page.

- [ ] **Step 5: Home page async**

```tsx
export default async function Home() {
  const [projects, settings] = await Promise.all([getPublicProjects(), getPublicSettings()]);
  return (
    <main>
      ...
      <PortfolioGallery projects={projects} />
      ...
      <Contact settings={settings} />
      <Footer settings={settings} />
    </main>
  );
}
```

- [ ] **Step 6: next.config images**

Allow Vercel Blob host in `images.remotePatterns` (exact hostname form supported by Next 15 — verify during implementation).

- [ ] **Step 7: typecheck + commit**

```bash
git add src/lib/content/get-public-content.ts src/components next.config.mjs src/app
git commit -m "feat: wire public site to Blob content and social icons"
```

---

### Task 9: Docs, env checklist, verification

**Files:**
- Modify: `README.md` (short Admin section: env vars, hash command, Blob token, `/admin`)

- [ ] **Step 1: README Admin section** (French, concise)

Cover: create Blob store in Vercel, set env, generate password hash, deploy, open `/admin/login`.

- [ ] **Step 2: Full verification**

```bash
cd /root/Corvus && npm test && npm run typecheck && npm run lint && npm run build
```

Expected: all green. Build may warn if Blob token absent — public fallback must still render.

- [ ] **Step 3: Manual smoke (local with `.env.local`)**

1. Login OK / bad password fails
2. Upload via DnD + via picker → appears in gallery after refresh
3. Delete project → gone
4. Save socials → icons on Contact/Footer
5. Logged-out `/admin` redirects to login; `/api/admin/projects` → 401

- [ ] **Step 4: Final commit**

```bash
git add README.md
git commit -m "docs: document admin dashboard setup"
```

---

## Spec coverage checklist

| Spec item | Task |
| --- | --- |
| Auth.js email/password | 4 |
| Vercel Blob images + JSON | 3, 5 |
| Add/delete realizations | 5, 7 |
| DnD + file picker | 7 |
| Contact + address + socials | 5, 7, 8 |
| Social icons public | 8 |
| Fallback to static data | 1, 3, 8 |
| Session protection | 4, 5, 6 |
| Upload validation 5MB | 2, 5 |
| Env documentation | 4, 9 |

## Self-review notes

- No TBD placeholders in steps.
- Types consistent: `AdminProject.imageUrl` → gallery via `adminProjectToProject` → `Project.image`.
- Social networks: instagram | linkedin | facebook | tiktok only.
- Legacy static `/projects/...` URLs remain deletable from JSON without Blob `del`.
