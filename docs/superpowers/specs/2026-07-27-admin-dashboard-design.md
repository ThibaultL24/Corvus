<!-- docs/superpowers/specs/2026-07-27-admin-dashboard-design.md -->
# Admin Dashboard — Design Spec

Date: 2026-07-27  
Project: Corvus Studio (Next.js 15, Vercel)

## Goal

Provide a minimal admin dashboard so Dylan can:

1. Add / delete portfolio images (“Mes réalisations”) via drag-and-drop or file picker
2. Edit contact info and social links (Instagram, LinkedIn, Facebook, TikTok, X)
3. See social icons (small app logos) on the public site when URLs are set

Out of scope for MVP: editing About/Hero/Pricing copy, categories, reordering, multi-user accounts, public signup.

## Decisions

| Topic | Choice |
| --- | --- |
| Auth | Auth.js (NextAuth) Credentials — single admin via env |
| Images | Vercel Blob |
| Content | JSON files in Vercel Blob (`content/projects.json`, `content/settings.json`) |
| Scope | Minimal (projects + contact/socials) |
| Upload UX | Drag-and-drop + native file picker |

## Architecture

```
Public site ──► read Blob JSON (+ fallback src/data/*)
Admin /admin ──► Auth.js session ──► API routes ──► Blob (JSON + images)
```

### Routes

| Path | Role |
| --- | --- |
| `/admin/login` | Email + password form |
| `/admin` | Dashboard (tabs: Réalisations, Contact) |
| `/api/auth/[...nextauth]` | Auth.js |
| `GET/PUT /api/admin/settings` | Contact + socials |
| `GET/POST /api/admin/projects` | List / create project |
| `DELETE /api/admin/projects/[id]` | Delete project (+ Blob image) |
| `POST /api/admin/upload` | Issue a short-lived admin upload token |

### Env vars (Vercel)

- `AUTH_SECRET`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD_HASH` (bcrypt)
- `BLOB_READ_WRITE_TOKEN`
- `NEXTAUTH_URL` (production URL)

## Data model

### Project

```ts
interface AdminProject {
  id: string;          // slug or uuid
  title: string;
  imageUrl: string;    // Vercel Blob public URL
  createdAt: string;   // ISO
}
```

Stored as `content/projects.json`: `{ "projects": AdminProject[] }`.

Image path convention: `projects/<id>.<ext>` in Blob.

### Settings

```ts
interface SiteSettings {
  email: string;
  address?: string;
  responseTime: string;
  socials: {
    instagram?: string;  // full URL
    linkedin?: string;
    facebook?: string;
    tiktok?: string;
    x?: string;
  };
}
```

Stored as `content/settings.json`.

Empty social URL → that network is hidden on the public site.

### Fallback

If Blob JSON is missing or unreadable, the public site uses existing `src/data/projects.ts` and `src/data/site-content.ts` (Instagram/email as today). Admin write creates Blob files on first save.

## Public UI changes

- Contact section and Footer: replace single Instagram text link with a row of social icon links (Instagram, LinkedIn, Facebook, TikTok, X) for each configured URL.
- Icons: Lucide or simple inline SVGs matching each network; cyan on hover, consistent size (~20–24px).
- Email + optional address + responseTime remain as text.

## Admin UI

### Login (`/admin/login`)

- Dark Corvus styling, email + password, error state on bad credentials.
- Redirect to `/admin` when authenticated.

### Dashboard (`/admin`)

Two tabs:

**Réalisations**

- Grid of thumbnails + title + delete action (confirm).
- Drop zone: drag-and-drop OR “Choisir un fichier”.
- On file select/drop: optional title field (default = filename without extension), then upload + append to projects JSON.
- Accept: `image/jpeg`, `image/png`, `image/webp`. Max 15 MB.

**Contact**

- Fields: email, address (optional), responseTime.
- Social URL fields: Instagram, LinkedIn, Facebook, TikTok, X.
- Save → `PUT /api/admin/settings`.

No public registration. One admin only.

## Security

- All `/api/admin/*` and `/admin` (except login) require valid session.
- Middleware or server-side session check on admin layout.
- Upload MIME + size constraints are embedded in a short-lived token issued only to an authenticated admin.
- Images upload directly from the browser to Vercel Blob; the read/write token is never exposed.

## Migration / bootstrap

1. Seed initial `settings.json` from current `siteContent.contact` (email, Instagram URL, responseTime).
2. Seed `projects.json` from current `projects` array (titles + existing `/projects/...` public paths) OR leave empty and keep fallback until first admin save.
3. Prefer: keep static images as fallback; new uploads go to Blob only. Deleting a Blob-managed project removes Blob object; deleting legacy static entries only removes them from the JSON overlay once projects are fully managed via Blob.

MVP simplification: on first admin load, if no Blob projects file, copy current project list (with existing public URLs) into Blob JSON so admin can delete/add from one place. New images always upload to Blob.

## Success criteria

- Admin can log in with env credentials.
- Admin can add an image via DnD and via file picker; it appears in “Mes réalisations”.
- Admin can delete a realization; it disappears from the gallery.
- Admin can edit email/address/responseTime and social URLs; public Contact + Footer show icons for filled networks only.
- Unauthenticated users cannot access `/admin` or admin APIs.

## Non-goals (later)

- Edit hero / about / pricing texts
- Reorder gallery
- Categories / filters
- Multiple admins
- Image crop / resize UI
