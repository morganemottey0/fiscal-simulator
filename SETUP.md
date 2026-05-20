# Simulateur Fiscal FR — Guide de démarrage

## Prérequis

- Node.js 18+
- npm 9+
- Docker (pour PostgreSQL)
- ou PostgreSQL 14+ installé localement

---

## Installation

### 1. Cloner et installer les dépendances

```bash
cd simulateur-fiscal
npm install
```

### 2. Démarrer PostgreSQL via Docker

```bash
docker-compose up -d
```

Ou configurez votre propre instance PostgreSQL et adaptez la `DATABASE_URL` dans `apps/backend/.env`.

### 3. Configurer les variables d'environnement

Le fichier `apps/backend/.env` est déjà créé avec les valeurs par défaut. En production, changez les clés JWT.

### 4. Créer la base de données et les tables

```bash
cd apps/backend
npx prisma migrate dev --name init
```

### 5. Seeder la base (utilisateurs de démonstration + presets)

```bash
npx ts-node prisma/seed.ts
```

### 6. Lancer l'application

Depuis la racine :

```bash
npm run dev
```

- Backend : http://localhost:3000
- Frontend : http://localhost:5173
- Swagger docs : http://localhost:3000/api/docs

---

## Comptes de démonstration

| Rôle  | Email                        | Mot de passe |
|-------|------------------------------|--------------|
| ADMIN | admin@simulateur-fiscal.fr   | admin123     |
| USER  | test@example.com             | user123      |

---

## Architecture

```
simulateur-fiscal/
├── apps/
│   ├── backend/          # NestJS API
│   │   ├── src/
│   │   │   ├── auth/         # JWT Auth
│   │   │   ├── users/        # Gestion utilisateurs
│   │   │   ├── simulations/  # Calculs + CRUD simulations
│   │   │   ├── admin/        # Routes admin
│   │   │   ├── pdf/          # Génération PDF Puppeteer
│   │   │   ├── presets/      # Profils types
│   │   │   └── prisma/       # Service Prisma
│   │   └── prisma/
│   │       ├── schema.prisma
│   │       └── seed.ts
│   └── frontend/         # React + Vite + TailwindCSS
│       └── src/
│           ├── pages/        # Routes pages
│           ├── components/   # Composants réutilisables
│           ├── stores/       # Zustand (auth + simulation)
│           ├── lib/          # API client + calculateur local
│           └── types/        # TypeScript types
├── docker-compose.yml
└── package.json          # Workspace root
```

---

## Endpoints API principaux

### Auth
- `POST /auth/register` — Créer un compte
- `POST /auth/login` — Connexion → access_token + refresh_token
- `POST /auth/refresh` — Renouveler le token
- `GET /auth/me` — Profil connecté

### Simulations (authentifié)
- `POST /simulations` — Créer et calculer
- `GET /simulations` — Historique
- `GET /simulations/:id` — Détail
- `PATCH /simulations/:id` — Renommer
- `DELETE /simulations/:id` — Supprimer
- `GET /simulations/:id/pdf` — Télécharger PDF

### Presets (public)
- `GET /presets` — Liste des profils types

### Admin (rôle ADMIN)
- `GET /admin/users` — Tous les utilisateurs
- `PATCH /admin/users/:id/role` — Changer le rôle
- `GET /admin/simulations` — Toutes les simulations
- `GET /admin/stats` — Statistiques globales
- `POST /admin/presets` — Créer un preset

---

## Tests

```bash
cd apps/backend
npm test
```

Tests unitaires sur `CalculationService` : barème IR, quotient familial, calcul des 7 statuts.

---

## Statuts fiscaux simulés

| # | Statut | Protection | Complexité |
|---|--------|-----------|-----------|
| 1 | Micro-entreprise | Faible | Très simple |
| 2 | EI au réel | Moyenne | Simple |
| 3 | EURL (IS) | Moyenne | Complexe |
| 4 | SASU | Élevée | Complexe |
| 5 | Portage salarial | Élevée | Très simple |
| 6 | Salarié CDI | Élevée | Très simple |
| 7 | SARL gérant maj. | Moyenne | Complexe |

---

## Notes légales

Les calculs sont des estimations basées sur les barèmes 2024. Cette application ne remplace pas les conseils d'un expert-comptable.
