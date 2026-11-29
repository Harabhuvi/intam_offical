# INTAM SOLUTIONS — Database Migrations Guide

> **Stack:** NestJS · TypeScript · TypeORM 0.3.x · PostgreSQL 16  
> **Last updated:** 2026-11-29  
> **Migration table:** `migrations`  
> **Synchronize in production:** ❌ Always `false`

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Environment Setup](#2-environment-setup)
3. [NPM Scripts Reference](#3-npm-scripts-reference)
4. [Daily Developer Workflow](#4-daily-developer-workflow)
5. [Creating a New Migration](#5-creating-a-new-migration)
6. [Migration File Structure](#6-migration-file-structure)
7. [Running Migrations](#7-running-migrations)
8. [Checking Migration Status](#8-checking-migration-status)
9. [Rolling Back Migrations](#9-rolling-back-migrations)
10. [Test Database Workflow](#10-test-database-workflow)
11. [CI/CD Pipeline Integration](#11-cicd-pipeline-integration)
12. [Production Deployment](#12-production-deployment)
13. [Safety Rules](#13-safety-rules)
14. [Troubleshooting](#14-troubleshooting)
15. [Migration History](#15-migration-history)

---

## 1. Architecture Overview

```
backend/
├── src/
│   └── database/
│       ├── data-source.ts          ← Single TypeORM DataSource (CLI + runtime)
│       ├── database.module.ts      ← NestJS module; wraps dataSourceOptions
│       └── migrations/
│           ├── 1732800000000-InitialSchemaAndIndexes.ts   ← Applied ✅
│           └── 1733000000000-EntityArchitectureV2.ts      ← Applied ✅
├── .env                            ← Local dev config (not committed)
├── .env.example                    ← Reference template (committed)
├── .env.test                       ← Test DB overrides (committed; no secrets)
└── .env.local                      ← Personal overrides (not committed)
```

### Key design decisions

| Decision | Reason |
|---|---|
| `synchronize: false` always in production | Schema is owned by migration files, not TypeORM's auto-sync. Auto-sync can drop columns, rename constraints, and corrupt data silently. |
| Single `DataSource` for CLI + runtime | `database.module.ts` spreads `dataSourceOptions` from `data-source.ts`. Both always see identical config — no schema drift. |
| `dotenv` with layered priority | Env vars set in the shell (CI secrets, Docker) always win. `.env.local` overrides `.env` for personal dev; `.env.test` overrides for the test database only. |
| `DB_NAME` auto-suffixed `_test` in test mode | Prevents accidentally running test migrations against the development database. |
| Explicit `migrationsTableName: 'migrations'` | Avoids relying on TypeORM defaults if a future upgrade changes them. |

---

## 2. Environment Setup

### 2.1 Copy the example env file

```bash
cp .env.example .env
# Edit .env — fill in DB_PASSWORD, JWT_SECRET, etc.
```

### 2.2 Required environment variables

| Variable | Required | Default | Notes |
|---|---|---|---|
| `DB_HOST` | ✅ | — | PostgreSQL hostname |
| `DB_PORT` | ✅ | — | Usually `5432` |
| `DB_NAME` | ✅ | — | Main database name |
| `DB_USER` | ✅ | — | PostgreSQL username |
| `DB_PASSWORD` | ✅ | — | PostgreSQL password |
| `DB_SYNC` | ❌ | `false` | Set `true` only in local dev; **never in production** |
| `DB_LOGGING` | ❌ | `true` | `false` to suppress SQL logs |
| `DB_SSL` | ❌ | `false` | `true` for cloud-managed databases |
| `DB_POOL_MAX` | ❌ | `20` | Maximum pool connections |
| `DB_POOL_MIN` | ❌ | `2` | Minimum pool connections |
| `TEST_DB_NAME` | ❌ | `${DB_NAME}_test` | Override test database name |

### 2.3 Env file priority (highest → lowest)

```
Process environment (CI secrets, Docker env, shell export)
  └── .env.test    (when NODE_ENV=test)
       └── .env.local   (personal developer overrides)
            └── .env    (committed defaults)
```

---

## 3. NPM Scripts Reference

All migration scripts require the backend to be **built first** (`npm run build`), because TypeORM CLI reads compiled JS from `dist/`.

| Script | Command | Description |
|---|---|---|
| `migration:show` | `typeorm migration:show -d dist/...` | List all migrations with status `[X]` applied / `[ ]` pending |
| `migration:run` | `typeorm migration:run -d dist/...` | Apply all pending migrations to dev DB |
| `migration:run:test` | `cross-env NODE_ENV=test typeorm migration:run ...` | Apply all pending migrations to test DB |
| `migration:revert` | `typeorm migration:revert -d dist/...` | Revert the last applied migration (runs `down()`) |
| `migration:generate` | `npm run build && typeorm migration:generate ...` | Auto-generate a migration by diffing entities vs DB schema |
| `migration:create` | `typeorm migration:create <path/Name>` | Create an empty migration file (manual SQL) |
| `db:create:test` | `ts-node src/database/scripts/create-test-db.ts` | Create the test database if it does not exist |
| `db:seed:admin` | `ts-node src/database/scripts/seed-admin.ts` | Insert the first admin user (idempotent) |
| `db:explain` | `ts-node src/database/scripts/explain-queries.ts` | Run EXPLAIN ANALYZE on critical queries |

---

## 4. Daily Developer Workflow

### Starting a new feature that requires a schema change

```bash
# 1. Write / update entity files in src/

# 2. Build so TypeORM can diff entities vs current DB schema
npm run build

# 3. Generate the migration (auto-diffs entities vs live DB)
npm run migration:generate -- src/database/migrations/AddMyFeature

# 4. Review the generated migration file carefully!
#    - Verify no unexpected DROP TABLE or DROP COLUMN statements
#    - Add a down() method if one was not generated
#    - Rename the file to have a human-readable name

# 5. Run the migration on your local dev DB
npm run migration:run

# 6. Verify status
npm run migration:show
# Expected: [X] ... InitialSchemaAndIndexes
#           [X] ... EntityArchitectureV2
#           [X] ... AddMyFeature

# 7. Run tests (they use the test DB, not your dev DB)
npm test
```

---

## 5. Creating a New Migration

### Option A — Auto-generate from entity changes (recommended)

```bash
npm run build
npm run migration:generate -- src/database/migrations/YourMigrationName
```

TypeORM diffs current entity decorators against the live database schema and generates the SQL automatically. **Always review the output** before applying — TypeORM can generate `DROP COLUMN` statements if columns appear to have been removed.

### Option B — Manual empty migration

```bash
npm run migration:create -- src/database/migrations/YourMigrationName
```

Creates a skeleton with empty `up()` and `down()` methods. Use this when:
- Adding indexes (`CREATE INDEX CONCURRENTLY`)
- Seeding reference data
- Making changes TypeORM cannot auto-diff (e.g. switching column types, adding constraints)
- Backfilling data

### Naming convention

```
{unix-timestamp}-{PascalCaseName}.ts

Examples:
  1733100000000-AddUserAvatarIndex.ts
  1733200000000-BackfillProductSlugs.ts
  1733300000000-AddCreatedByAuditColumns.ts
```

---

## 6. Migration File Structure

```typescript
import { MigrationInterface, QueryRunner } from 'typeorm';

export class YourMigrationName1733100000000 implements MigrationInterface {
  name = 'YourMigrationName1733100000000';  // must match filename timestamp

  /**
   * up() — applies the schema change.
   * Always wrapped in TypeORM's implicit transaction.
   * Keep changes atomic — one logical schema change per migration.
   */
  public async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "users" ADD COLUMN "avatarUrl" varchar`);
    await q.query(`CREATE INDEX "IDX_users_avatarUrl" ON "users" ("avatarUrl")`);
  }

  /**
   * down() — safely reverses the change applied in up().
   * Required for every migration. The order of operations is the reverse of up().
   * Never use DROP TABLE here — only ALTER TABLE DROP COLUMN or DROP INDEX.
   */
  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP INDEX IF EXISTS "IDX_users_avatarUrl"`);
    await q.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "avatarUrl"`);
  }
}
```

### Rules for migration files

1. **Never modify an already-applied migration.** The `migrations` table tracks applied migrations by name and timestamp. Modifying a file that has been applied will not re-run it — you must create a new migration.
2. **Always implement `down()`** so rollbacks are possible.
3. **Avoid `DROP TABLE` in `down()`** — prefer `DROP COLUMN` or `ALTER TABLE ... SET DEFAULT` to avoid data loss on rollback.
4. **Use `IF EXISTS` / `IF NOT EXISTS`** where possible to make migrations idempotent.
5. **Test on the test DB first** before running on development or production.
6. **One logical change per migration** — easier to review, revert, and understand in history.

---

## 7. Running Migrations

### Against the development database

```bash
# Always build first — CLI reads from dist/
npm run build
npm run migration:run
```

### Against the test database

```bash
# Create the test DB if it doesn't exist yet
npm run db:create:test

npm run build
npm run migration:run:test
```

### Against production (via CI/CD)

```bash
# In CI — env vars injected by secrets manager
NODE_ENV=production npm run build
NODE_ENV=production npm run migration:run
```

> ⚠️ **Never run `migration:run` manually in production** unless a CI pipeline is not available. When you must, always take a database snapshot first.

---

## 8. Checking Migration Status

```bash
npm run migration:show
```

**Output legend:**
- `[X]` — Migration has been applied to the connected database
- `[ ]` — Migration is pending (exists in source, not yet applied)

**Example output:**
```
[X] 1 InitialSchemaAndIndexes1732800000000
[X] 2 EntityArchitectureV21733000000000
[ ]   AddCreatedByAuditColumns1733300000000   ← pending
```

---

## 9. Rolling Back Migrations

```bash
# Reverts the LAST applied migration (runs its down() method)
npm run migration:revert
```

To revert multiple migrations, run `migration:revert` once per migration in reverse order.

```bash
# Revert 2 migrations in sequence
npm run migration:revert   # reverts migration #3
npm run migration:revert   # reverts migration #2
```

> ⚠️ **Always test rollback on the test DB before running on production.**

```bash
# Safe rollback test workflow
npm run migration:run:test      # bring test DB up to current
npx cross-env NODE_ENV=test typeorm migration:revert -d dist/database/data-source.js
npx cross-env NODE_ENV=test typeorm migration:run   -d dist/database/data-source.js
npm run migration:show          # verify dev DB is unchanged
```

---

## 10. Test Database Workflow

The test database (`postgres_test` by default) is a full copy of the schema used for integration tests. It is never shared with development data.

```bash
# Step 1 — Create the test database (one-time setup)
npm run db:create:test

# Step 2 — Apply all migrations to the test DB
npm run migration:run:test

# Step 3 — Run the test suite (uses test DB automatically)
npm test

# Step 4 — After schema changes: re-run test migrations
npm run build
npm run migration:run:test
npm test
```

### How the test DB is selected

| Variable | Value in test mode |
|---|---|
| `NODE_ENV` | `test` (set by `cross-env`) |
| `DB_NAME` | Derived: `${DB_NAME}_test` from `.env`, or `TEST_DB_NAME` if set |
| Credentials | Same as dev (inherited from `.env`, not `.env.test`) |

`.env.test` overrides only `NODE_ENV`, `DB_SYNC=false`, and `DB_LOGGING=false`. It never overrides `DB_PASSWORD` so the same PostgreSQL user is used for both databases.

---

## 11. CI/CD Pipeline Integration

### Recommended `ci.yml` backend job

```yaml
jobs:
  backend:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16-alpine
        env:
          POSTGRES_DB: intam_db_test
          POSTGRES_USER: postgres
          POSTGRES_PASSWORD: ${{ secrets.DB_PASSWORD_TEST }}
        ports: ['5432:5432']
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    env:
      DB_HOST: localhost
      DB_PORT: 5432
      DB_NAME: intam_db_test
      DB_USER: postgres
      DB_PASSWORD: ${{ secrets.DB_PASSWORD_TEST }}
      DB_SYNC: 'false'
      DB_LOGGING: 'false'
      JWT_SECRET: ${{ secrets.JWT_SECRET_TEST }}
      JWT_REFRESH_SECRET: ${{ secrets.JWT_REFRESH_SECRET_TEST }}
      NODE_ENV: test

    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: npm, cache-dependency-path: backend/package-lock.json }
      - run: npm ci
        working-directory: backend
      - run: npm run type-check
        working-directory: backend
      - run: npm run lint
        working-directory: backend
      - run: npm run build
        working-directory: backend
      - run: npm run migration:run    # apply migrations to CI test DB
        working-directory: backend
      - run: npm test                 # run all 197 tests
        working-directory: backend
```

### Production deployment migration step

```yaml
  deploy:
    environment: production
    steps:
      - name: Run migrations
        run: |
          cd backend
          npm ci --production
          npm run build
          NODE_ENV=production npm run migration:run
        env:
          DB_HOST: ${{ secrets.PROD_DB_HOST }}
          DB_NAME: ${{ secrets.PROD_DB_NAME }}
          DB_USER: ${{ secrets.PROD_DB_USER }}
          DB_PASSWORD: ${{ secrets.PROD_DB_PASSWORD }}
```

---

## 12. Production Deployment

### Pre-deployment checklist

- [ ] All migrations have been tested on the test database
- [ ] `migration:revert` tested and works for each new migration
- [ ] Database backup taken before deployment
- [ ] `DB_SYNC=false` confirmed in production env
- [ ] No `DROP TABLE` statements in new migrations
- [ ] `migration:show` verified on a staging environment (if available)

### Deployment order

1. **Take database snapshot** (GCP Cloud SQL: `gcloud sql backups create ...`)
2. Run `npm run migration:run` (CI pipeline preferred)
3. Verify `npm run migration:show` shows all `[X]`
4. Deploy the new application binary
5. Monitor application logs for 5 minutes post-deployment

### Rollback procedure

```bash
# 1. Revert the last migration
npm run migration:revert

# 2. Re-deploy the previous application version
# 3. Verify migration:show still shows the correct state
npm run migration:show
```

---

## 13. Safety Rules

| Rule | Why |
|---|---|
| ❌ Never set `DB_SYNC=true` in production | TypeORM auto-sync can drop columns/indexes without warning |
| ❌ Never modify an already-applied migration | The migrations table tracks by name; re-running does not re-apply |
| ❌ Never `DROP TABLE` in `down()` | Data loss on rollback is unrecoverable |
| ❌ Never commit `.env` with real credentials | Use `.env.example` as the committed reference |
| ✅ Always test rollback on test DB | Confirm `down()` works before running in production |
| ✅ Always build before running CLI scripts | CLI reads `dist/` — stale builds cause silent errors |
| ✅ Always review auto-generated migrations | TypeORM may generate `DROP COLUMN` for renamed columns |
| ✅ Take a database backup before production migrations | Cloud SQL supports on-demand backups |

---

## 14. Troubleshooting

### `Error: database "X" does not exist`

```bash
# Create the missing database
npm run db:create:test    # for test DB
# Or manually:
psql -U postgres -c "CREATE DATABASE intam_db;"
```

### `SyntaxError: Invalid or unexpected token` in migration:run

The CLI reads compiled JS from `dist/`. Run `npm run build` first, then retry.

### `No migrations are pending` but I added a new migration

1. Run `npm run build` — the new TypeScript file must be compiled first
2. Check `npm run migration:show` to see the current state
3. If the migration shows `[ ]` (pending), run `npm run migration:run`

### `Error: Missing required environment variables: DB_PASSWORD`

Your `.env` is missing or incomplete. Copy from `.env.example`:
```bash
cp .env.example .env
# Fill in DB_PASSWORD, JWT_SECRET, JWT_REFRESH_SECRET
```

### `QueryFailedError: relation "X" already exists`

The migration was partially applied. Check `npm run migration:show` and the state of the `migrations` table:
```sql
SELECT * FROM migrations ORDER BY id DESC;
```

If the migration is not recorded but the schema change was partially applied, you may need to manually clean up the partial state before re-running.

### `migration:revert` says `No migrations to revert`

All migrations have already been reverted, or the migrations table is empty. Check:
```bash
npm run migration:show
```

---

## 15. Migration History

| # | File | Description | Applied | Status |
|---|---|---|---|---|
| 1 | `1732800000000-InitialSchemaAndIndexes.ts` | Full schema: 9 tables, 5 enums, 19 B-tree indexes, `uuid-ossp` extension | 2026-11-28 | ✅ Applied |
| 2 | `1733000000000-EntityArchitectureV2.ts` | FK on `notifications.userId → users.id` (SET NULL); `simple-array → jsonb` for features/technologies/requirements; `startDate`/`endDate → timestamptz` | 2026-11-29 | ✅ Applied |

### Upcoming (approved, not yet implemented)

| Priority | Change | Migration needed |
|---|---|---|
| P2 | Add `pg_trgm` GIN indexes for full-text search | `AddTrigramSearchIndexes` |
| P2 | Add `createdBy`/`updatedBy` audit columns | `AddAuditColumns` |
| P2 | Add `projects.startDate` B-tree index | `AddProjectDateIndex` |
| P3 | Seed admin user via migration | `SeedAdminUser` |

---

*This document is version-controlled alongside the migration files in `backend/src/database/migrations/`.*
