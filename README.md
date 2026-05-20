# French Tax Simulator

A full-stack web application to compare 7 legal/tax statuses for French freelancers and entrepreneurs. It estimates the monthly net income for each status based on 2024 tax brackets and helps users choose the most advantageous setup for their personal situation.

---

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| **Backend** | NestJS 10, TypeScript, Prisma 5, PostgreSQL 16 |
| **Frontend** | React 18, Vite 5, TailwindCSS 3, Zustand, Recharts |
| **Auth** | JWT (access token + refresh token), bcrypt |
| **PDF** | Puppeteer |
| **API Docs** | Swagger / OpenAPI |
| **Infra** | Docker Compose (PostgreSQL) |
| **Tests** | Jest + ts-jest |

---

## Features

- Real-time simulation across 7 tax statuses
- Visual comparison with bar charts (Recharts)
- Family quotient and 2024 income tax brackets
- Support for the flat-rate withholding tax option (micro-enterprise)
- Save and name simulations (authenticated users)
- Simulation history and detail view
- PDF export of simulation results
- Presets (pre-configured profile templates)
- Admin dashboard (user management, simulations, presets, global stats)

---

## Project Architecture

```
simulateur-fiscal/
├── apps/
│   ├── backend/                  # NestJS API
│   │   ├── src/
│   │   │   ├── auth/             # JWT authentication
│   │   │   ├── users/            # User management
│   │   │   ├── simulations/      # Tax calculations + CRUD
│   │   │   ├── admin/            # Admin-only routes
│   │   │   ├── pdf/              # PDF generation via Puppeteer
│   │   │   ├── presets/          # Profile presets
│   │   │   ├── common/           # Guards, decorators, filters
│   │   │   └── prisma/           # Prisma service
│   │   └── prisma/
│   │       ├── schema.prisma     # Database schema
│   │       └── seed.ts           # Demo data seeder
│   └── frontend/                 # React SPA (Vite)
│       └── src/
│           ├── pages/            # LandingPage, Login, Register,
│           │                     # SimulatorPage, HistoryPage,
│           │                     # SimulationDetailPage, Admin/*
│           ├── components/       # Navbar, SimulatorInputs,
│           │                     # ComparisonBars, ResultsTable,
│           │                     # SaveModal, PresetsModal
│           ├── stores/           # Zustand: authStore, simulationStore
│           ├── lib/              # axios API client, local calculator, formatters
│           └── types/            # Shared TypeScript types
├── docker-compose.yml            # PostgreSQL 16
├── package.json                  # npm workspace root
└── SETUP.md                      # Quick-start guide
```

---

## Database Schema

```
User          — id, email, password (bcrypt), firstName, lastName, role (USER | ADMIN)
Simulation    — id, userId, name, inputs (JSON), results (JSON), bestStatus, netMonthly
Preset        — id, name, description, inputs (JSON), isPublic
RefreshToken  — id, token, userId, expiresAt
```

---

## Simulated Tax Statuses

| # | Status | Social Protection | Admin Complexity |
|---|--------|-------------------|-----------------|
| 1 | Micro-enterprise | Low | Very simple |
| 2 | Sole trader (actual expenses) | Medium | Simple |
| 3 | EURL (corporate tax) | Medium | Complex |
| 4 | SASU | High | Complex |
| 5 | Portage salarial (umbrella company) | High | Very simple |
| 6 | Salaried employee (CDI) | High | Very simple |
| 7 | SARL (majority managing partner) | Medium | Complex |

### Input Parameters

- Annual revenue
- Activity type (retail/resale, BIC services, BNC)
- Marital status (single, married, PACS) and number of children
- Other household income
- Deductible business expenses
- Desired dividends (EURL / SASU / SARL)
- Madelin pension contributions
- Portage management fee rate
- Flat-rate withholding tax option (micro-enterprise)

### Calculations Applied

- **Income tax brackets 2024**: 5 bands (0%, 11%, 30%, 41%, 45%)
- **Family quotient** with cap on tax advantage (1,759 EUR per half-share)
- **Corporate tax (IS)**: reduced rate 15% up to 42,500 EUR, then 25%
- **Dividend flat tax**: 30% (12.8% income tax + 17.2% social levies)
- **Self-employed social contributions (TNS)**: ~40–45% depending on status
- **Employee social charges**: ~45% employer + ~22% employee

---

## Installation & Setup

### Prerequisites

- Node.js 18+
- npm 9+
- Docker (or PostgreSQL 14+ installed locally)

### 1. Install dependencies

```bash
npm install
```

### 2. Start PostgreSQL

```bash
docker-compose up -d
```

Or configure your own PostgreSQL instance and update `DATABASE_URL` in `apps/backend/.env`.

### 3. Environment variables

The `apps/backend/.env` file must contain:

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/simulateur_fiscal"
JWT_SECRET="your-jwt-secret"
JWT_REFRESH_SECRET="your-refresh-secret"
FRONTEND_URL="http://localhost:5173"
PORT=3000
```

Copy the example file as a starting point:

```bash
cp .env.example apps/backend/.env
```

### 4. Run database migrations

```bash
cd apps/backend
npx prisma migrate dev --name init
```

### 5. Seed demo data

```bash
npx ts-node prisma/seed.ts
```

Or from the root:

```bash
npm run db:seed
```

### 6. Start the application

```bash
# From the root — starts backend + frontend concurrently
npm run dev
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:3000 |
| Swagger docs | http://localhost:3000/api/docs |
| Prisma Studio | `npm run db:studio` |

---

## Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| ADMIN | admin@simulateur-fiscal.fr | admin123 |
| USER | test@example.com | user123 |

---

## Available Scripts

From the root:

```bash
npm run dev              # Start backend + frontend in dev mode
npm run dev:backend      # Backend only
npm run dev:frontend     # Frontend only
npm run build            # Production build for both apps
npm run db:migrate       # Run Prisma migrations
npm run db:seed          # Seed the database
npm run db:studio        # Open Prisma Studio
```

From `apps/backend/`:

```bash
npm test                 # Run unit tests
npm run test:watch       # Run tests in watch mode
```

---

## API Endpoints

### Authentication

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/auth/register` | Create an account |
| POST | `/auth/login` | Login => access_token + refresh_token |
| POST | `/auth/refresh` | Refresh the access token |
| GET | `/auth/me` | Get the authenticated user's profile |

### Simulations (authenticated)

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/simulations` | Create and calculate a simulation |
| GET | `/simulations` | Get user's simulation history |
| GET | `/simulations/:id` | Get simulation detail |
| PATCH | `/simulations/:id` | Rename a simulation |
| DELETE | `/simulations/:id` | Delete a simulation |
| GET | `/simulations/:id/pdf` | Download the PDF report |

### Presets (public)

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/presets` | List available profile presets |

### Administration (ADMIN role only)

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/admin/users` | List all users |
| PATCH | `/admin/users/:id/role` | Change a user's role |
| GET | `/admin/simulations` | List all simulations |
| GET | `/admin/stats` | Global platform statistics |
| POST | `/admin/presets` | Create a preset |

---

## Tests

Unit tests cover the `CalculationService`:

- 2024 income tax bracket application
- Family quotient calculation with cap
- Net income calculation for each of the 7 statuses

```bash
cd apps/backend
npm test
```

---

## Legal Notice

All calculations are **estimates** based on the 2024 French tax brackets and social contribution rates. They do not account for all individual situations (ACRE exemptions, special regimes, etc.). This application **does not replace the advice of a chartered accountant or legal advisor**.
