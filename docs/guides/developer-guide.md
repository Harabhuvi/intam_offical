# Developer Guide

## Prerequisites

| Tool | Min Version | Install |
|------|------------|---------|
| Node.js | 20 LTS | [nodejs.org](https://nodejs.org) |
| npm | 10+ | bundled with Node |
| PostgreSQL | 15+ | [postgresql.org](https://postgresql.org) |
| Git | 2.40+ | [git-scm.com](https://git-scm.com) |

---

## Local Development Setup

### 1. Clone & Install

```bash
git clone https://github.com/your-org/intam-official.git
cd intam-official
```

### 2. Database

```bash
# Create the database
psql -U postgres -c "CREATE DATABASE intam_db;"
```

### 3. Backend

```bash
cd backend
npm install
cp .env.example .env        # Fill in DB credentials and JWT secrets
npm run start:dev           # Starts on http://localhost:4000
```

### 4. Frontend

```bash
cd frontend
npm install
# .env.local is already created with defaults pointing to localhost:4000
npm run dev                 # Starts on http://localhost:3000
```

---

## Code Conventions

### TypeScript
- Strict mode enabled in both apps.
- Use interfaces for data shapes, `type` for unions/aliases.
- Always type function return values explicitly.

### Frontend (Next.js)
- Use App Router (`src/app/`) only — no Pages Router.
- **Server Components** by default; add `'use client'` only when needed.
- All cross-domain API calls go through `src/services/`.
- Feature slices (`src/features/<name>/`) own their local state.
- Import from barrel files (`@/components/ui`, `@/hooks`, etc.).
- Path alias `@/` resolves to `src/`.

### Backend (NestJS)
- Each domain = one NestJS module in `src/<domain>/`.
- DTOs for all incoming data, decorated with `class-validator`.
- Use `@Public()` decorator on routes that skip JWT auth.
- All responses are wrapped by `ResponseInterceptor`.
- Never throw raw errors — use NestJS built-in HTTP exceptions.

---

## Git Workflow

```bash
# Feature branch
git checkout -b feat/TICKET-123-my-feature

# Commit convention (Conventional Commits)
git commit -m "feat(products): add slug-based product retrieval"
git commit -m "fix(auth): handle expired refresh token edge case"
git commit -m "docs: update API endpoint reference"

# PR → develop → main
```

### Branch naming
- `feat/<ticket>-short-description`
- `fix/<ticket>-short-description`
- `chore/<description>`

---

## Running Migrations

```bash
cd backend

# Generate a new migration after entity changes
npm run migration:generate -- src/database/migrations/AddProductSlug

# Run all pending migrations
npm run migration:run

# Revert last migration
npm run migration:revert
```

---

## Environment Variables Reference

### Frontend (`.env.local`)

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000` | Backend API base URL |
| `NEXT_PUBLIC_APP_NAME` | `INTAM SOLUTIONS` | App display name |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` | Frontend public URL |

### Backend (`.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `DB_HOST` | ✅ | PostgreSQL host |
| `DB_PORT` | ✅ | PostgreSQL port (5432) |
| `DB_NAME` | ✅ | Database name |
| `DB_USER` | ✅ | Database user |
| `DB_PASSWORD` | ✅ | Database password |
| `JWT_SECRET` | ✅ | Access token signing secret |
| `JWT_REFRESH_SECRET` | ✅ | Refresh token signing secret |
| `JWT_EXPIRES_IN` | — | Access token lifetime (default `15m`) |
| `JWT_REFRESH_EXPIRES_IN` | — | Refresh token lifetime (default `7d`) |
| `MAIL_HOST` | — | SMTP host |
| `MAIL_USER` | — | SMTP username |
| `MAIL_PASSWORD` | — | SMTP password |
| `ALLOWED_ORIGINS` | — | Comma-separated CORS origins |
