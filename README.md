# Corvus Studio

Portfolio one-page pour **Corvus Studio**, un studio indépendant de création de visuels publicitaires premium.

L’univers du site mêle direction artistique sombre, esthétique cosmique, typographie monumentale, touches cyan/violet et galerie de réalisations animée.

## Aperçu

Le site présente :

- une page d’accueil immersive avec logo, slogan et offre principale ;
- un bandeau défilant de réalisations ;
- une galerie filtrable avec modale projet ;
- une section tarifs claire ;
- une liste des domaines de création ;
- une présentation du studio avec portrait ;
- des recommandations clients ;
- un formulaire de contact prêt à connecter à Formspree, Resend ou une API Next.js.

## Stack

- Next.js 15
- React 19
- TypeScript
- Tailwind CSS
- Framer Motion
- Lucide React
- next/image

## Lancer le projet

```bash
npm install
npm run dev
```

Le site sera disponible sur `http://localhost:3000`.

## Scripts utiles

```bash
npm run dev
npm run typecheck
npm run lint
npm run build
npm run start
```

## Structure principale

```text
src/
  app/
  components/
    layout/
    sections/
    ui/
  data/
  lib/
  types/
public/
  about/
  projects/
  recommendations/
```

## Contenu modifiable

Les contenus principaux sont centralisés pour rester simples à modifier :

- `src/data/site-content.ts` : textes du site, contact, paragraphes de présentation ;
- `src/data/projects.ts` : réalisations affichées dans la galerie ;
- `src/data/services.ts` : offre, tarifs et domaines de création.

## Déploiement

Le projet est prêt pour un déploiement sur Vercel.

```bash
npm run build
```

Si le build passe, le site peut être publié directement depuis le repository GitHub.

## Administration

Back-office sur `/admin/login` pour gérer les réalisations, les images et les réseaux sociaux (Vercel Blob + Auth.js).

### Prérequis Vercel

1. Créer un **Blob store** dans le projet Vercel (Storage → Blob).
2. Copier le token **Read/Write** et le renseigner dans les variables d’environnement.

### Variables d’environnement

Voir `.env.example`. Variables requises :

| Variable | Rôle |
| --- | --- |
| `AUTH_SECRET` | Secret session Auth.js (`openssl rand -base64 32`) |
| `ADMIN_EMAIL` | Email de connexion admin |
| `ADMIN_PASSWORD_HASH` | Mot de passe haché (bcrypt, cost 12) |
| `BLOB_READ_WRITE_TOKEN` | Token Vercel Blob Read/Write |
| `NEXTAUTH_URL` | URL publique (`http://localhost:3000` en local, URL Vercel en prod) |

Générer le hash du mot de passe :

```bash
node -e "require('bcryptjs').hash('VOTRE_MOT_DE_PASSE', 12).then(console.log)"
```

Coller la sortie dans `ADMIN_PASSWORD_HASH` (local : `.env.local` ; production : Settings → Environment Variables sur Vercel).

### Déploiement

1. Configurer les variables ci-dessus sur Vercel.
2. Déployer le projet (push GitHub ou `vercel deploy`).
3. Ouvrir **`/admin/login`**, se connecter, puis gérer réalisations et réseaux sociaux.

Sans `BLOB_READ_WRITE_TOKEN`, le site public affiche les données statiques (`src/data/`).

Les routes `/api/admin/*` renvoient toujours `401` (JSON `{ "error": "Non autorisé" }`) sans session valide, quel que soit l'état de Blob. Une fois authentifié, si Blob est indisponible ou mal configuré, elles renvoient `503`.
