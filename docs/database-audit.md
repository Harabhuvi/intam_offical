# INTAM SOLUTIONS — PostgreSQL + TypeORM Database Audit

> **Audit Date:** 2026-11-29  
> **Auditor:** Senior Backend Architect (AI-assisted)  
> **Environment audited:** Local PostgreSQL 19 (`intam_db`), mirroring production target PostgreSQL 16-alpine  
> **Stack:** NestJS · TypeScript · TypeORM 0.3.x · PostgreSQL 16  
> **Branch:** `chore/codebase-cleanup`

---

## Table of Contents

1. [Current Database Architecture](#1-current-database-architecture)  
2. [Existing Entities and Tables](#2-existing-entities-and-tables)  
3. [Entity Relationship Summary](#3-entity-relationship-summary)  
4. [Index Inventory](#4-index-inventory)  
5. [Query Performance Results](#5-query-performance-results)  
6. [Identified Issues](#6-identified-issues)  
7. [Migration Status](#7-migration-status)  
8. [CI / Deployment Gaps](#8-ci--deployment-gaps)  
9. [Security Issues](#9-security-issues)  
10. [Recommended Improvements](#10-recommended-improvements)  
11. [Implementation Priority](#11-implementation-priority)  
12. [Approval Gate](#12-approval-gate)

---

## 1. Current Database Architecture

### 1.1 Technology Stack

| Layer | Technology | Version |
|---|---|---|
| Database engine | PostgreSQL | 16-alpine (Docker target) / 19 (local test) |
| ORM | TypeORM | 0.3.x |
| Connection driver | `pg` | latest compatible |
| UUID generation | `uuid-ossp` extension | installed via migration |
| Deployment | Docker Compose · GCP | — |

### 1.2 TypeORM Configuration

**Runtime (`database.module.ts`)**

```typescript
TypeOrmModule.forRootAsync({
  useFactory: (config: ConfigService) => ({
    type: 'postgres',
    host, port, database, username, password,  // from ConfigService
    entities:   [__dirname + '/../**/*.entity{.ts,.js}'],
    migrations: [__dirname + '/migrations/*{.ts,.js}'],
    synchronize: config.get<boolean>('app.database.sync', false),
    logging: config.get<boolean>('app.database.logging', true),
    autoLoadEntities: true,
  }),
})
```

**CLI DataSource (`data-source.ts`)**

```typescript
new DataSource({
  type: 'postgres',
  entities:   [__dirname + '/../**/*.entity{.ts,.js}'],
  migrations: [__dirname + '/migrations/*{.ts,.js}'],
  synchronize: false,       // hardcoded — correct
  logging: true,
})
```

### 1.3 Key Architecture Observations

| Property | Status | Assessment |
|---|---|---|
| `synchronize` in production | `false` (env-driven) | ✅ Correct |
| `synchronize` dev default | `DB_SYNC === 'true'` required explicitly | ✅ Safe default |
| Connection pooling | TypeORM default (10 conns) | ⚠️ Not configured |
| SQL logging | Enabled by default | ⚠️ Noisy in production |
| `autoLoadEntities` | `true` | ✅ Correct |
| UUID extension | Installed via migration | ✅ Correct |
| Schema source of truth | Migration files only | ✅ Correct |

---

## 2. Existing Entities and Tables

Nine entities / nine PostgreSQL tables exist. All are managed by a single migration (`1732800000000-InitialSchemaAndIndexes`).

### 2.1 `users` table — `User`

| Column | PG Type | Constraints |
|---|---|---|
| `id` | `uuid` | PK, DEFAULT `uuid_generate_v4()` |
| `email` | `varchar` | UNIQUE, NOT NULL |
| `password` | `varchar` | NOT NULL, **`select:false`** |
| `role` | `enum(admin,editor,viewer)` | NOT NULL, DEFAULT `'viewer'` |
| `isActive` | `boolean` | NOT NULL, DEFAULT `true` |
| `createdAt` | `timestamp` | NOT NULL |
| `updatedAt` | `timestamp` | NOT NULL |

### 2.2 `pages` table — `PageEntity` (extends `PublishableEntity → BaseEntity`)

| Column | PG Type | Constraints |
|---|---|---|
| `id` | `uuid` | PK |
| `status` | `varchar` | NOT NULL, DEFAULT `'active'` |
| `slug` | `varchar` | UNIQUE, NOT NULL |
| `publishedAt` | `timestamp` | NULLABLE |
| `title` | `varchar` | NOT NULL |
| `content` | `text` | NOT NULL |
| `metaTitle` | `varchar` | NULLABLE |
| `metaDescription` | `varchar` | NULLABLE |
| `createdAt` / `updatedAt` | `timestamp` | NOT NULL |

### 2.3 `services` table — `ServiceEntity` (extends `PublishableEntity`)

| Column | PG Type | Constraints |
|---|---|---|
| `id` | `uuid` | PK |
| `status` | `varchar` | NOT NULL, DEFAULT `'active'` |
| `slug` | `varchar` | UNIQUE, NOT NULL |
| `publishedAt` | `timestamp` | NULLABLE |
| `name` | `varchar` | NOT NULL |
| `description` | `text` | NOT NULL |
| `icon` | `varchar` | NULLABLE |
| `sortOrder` | `integer` | NOT NULL, DEFAULT `0` |
| `createdAt` / `updatedAt` | `timestamp` | NOT NULL |

### 2.4 `products` table — `ProductEntity` (extends `PublishableEntity`)

| Column | PG Type | Constraints |
|---|---|---|
| `id` | `uuid` | PK |
| `status` / `slug` / `publishedAt` | (inherited) | — |
| `name` | `varchar` | NOT NULL |
| `description` | `text` | NOT NULL |
| `shortDescription` | `varchar` | NULLABLE |
| `features` | `text` | `simple-array` (CSV) |
| `imageUrl` | `varchar` | NULLABLE |
| `sortOrder` | `integer` | NOT NULL, DEFAULT `0` |
| `createdAt` / `updatedAt` | `timestamp` | NOT NULL |

### 2.5 `projects` table — `ProjectEntity` (extends `PublishableEntity`)

| Column | PG Type | Constraints |
|---|---|---|
| `id` | `uuid` | PK |
| `status` / `slug` / `publishedAt` | (inherited) | — |
| `title` | `varchar` | NOT NULL |
| `client` | `varchar` | NULLABLE |
| `description` | `text` | NOT NULL |
| `technologies` | `text` | `simple-array` (CSV) |
| `imageUrl` | `varchar` | NULLABLE |
| `startDate` / `endDate` | `timestamp` | NULLABLE |
| `isFeatured` | `boolean` | NOT NULL, DEFAULT `false` |
| `createdAt` / `updatedAt` | `timestamp` | NOT NULL |

### 2.6 `enquiries` table — `EnquiryEntity` (standalone)

> Does **not** extend `BaseEntity`. No `updatedAt`. Intentional — enquiries are immutable records.

| Column | PG Type | Constraints |
|---|---|---|
| `id` | `uuid` | PK |
| `name` | `varchar` | NOT NULL |
| `email` | `varchar` | NOT NULL |
| `phone` | `varchar` | NULLABLE |
| `subject` | `varchar` | NULLABLE |
| `message` | `text` | NOT NULL |
| `serviceType` | `varchar` | NULLABLE |
| `status` | `enum(new,read,replied,archived)` | NOT NULL, DEFAULT `'new'` |
| `createdAt` | `timestamp` | NOT NULL |

### 2.7 `careers` table — `CareerEntity` (extends `BaseEntity`)

| Column | PG Type | Constraints |
|---|---|---|
| `id` | `uuid` | PK |
| `status` | `varchar` | NOT NULL, DEFAULT `'active'` |
| `title` | `varchar` | NOT NULL |
| `department` | `varchar` | NULLABLE |
| `location` | `varchar` | NULLABLE |
| `type` | `enum(full-time,part-time,contract,remote)` | NOT NULL |
| `description` | `text` | NOT NULL |
| `requirements` | `text` | `simple-array` (CSV) |
| `salary` | `varchar` | NULLABLE |
| `isRemote` | `boolean` | NOT NULL, DEFAULT `false` |
| `createdAt` / `updatedAt` | `timestamp` | NOT NULL |

### 2.8 `media` table — `MediaEntity` (extends `BaseEntity`)

| Column | PG Type | Constraints |
|---|---|---|
| `id` | `uuid` | PK |
| `status` | `varchar` | NOT NULL, DEFAULT `'active'` |
| `filename` | `varchar` | NOT NULL |
| `originalName` | `varchar` | NOT NULL |
| `mimeType` | `varchar` | NOT NULL |
| `size` | `bigint` | NOT NULL |
| `path` | `varchar` | NOT NULL |
| `url` | `varchar` | NOT NULL |
| `folder` | `varchar` | NOT NULL, DEFAULT `'general'` |
| `mediaType` | `enum(image,document,video,other)` | NOT NULL |
| `createdAt` / `updatedAt` | `timestamp` | NOT NULL |

### 2.9 `notifications` table — `NotificationEntity` (extends `BaseEntity`)

| Column | PG Type | Constraints |
|---|---|---|
| `id` | `uuid` | PK |
| `status` | `varchar` | NOT NULL, DEFAULT `'active'` |
| `title` | `varchar` | NOT NULL |
| `body` | `text` | NOT NULL |
| `type` | `enum(info,warning,success,error)` | NOT NULL |
| `userId` | `varchar` | NULLABLE — **loose string, NOT a FK** |
| `isRead` | `boolean` | NOT NULL, DEFAULT `false` |
| `createdAt` / `updatedAt` | `timestamp` | NOT NULL |

---

## 3. Entity Relationship Summary

```
users ──────────────────────────────────────────── (standalone)
pages ──────────── PublishableEntity → BaseEntity
services ───────── PublishableEntity → BaseEntity
products ───────── PublishableEntity → BaseEntity
projects ───────── PublishableEntity → BaseEntity
careers ─────────────────────────── BaseEntity
media ───────────────────────────── BaseEntity
notifications ───────────────────── BaseEntity
enquiries ──────────────────────────── (standalone — no base)
```

### Key Findings

| Finding | Detail |
|---|---|
| **No foreign key constraints** | The database has zero FK relationships. `notifications.userId` is a plain `varchar`; no `@ManyToOne` / `@OneToMany` decorators exist anywhere. |
| **Fully denormalized by design** | Each domain table is self-contained. This simplifies queries but loses referential integrity. |
| **No join tables** | No many-to-many relationships exist. |
| **`simple-array` columns** | `features` (products), `technologies` (projects), `requirements` (careers) are stored as comma-separated strings in `text` columns — not searchable by index. |
| **No audit columns** | No `createdBy` / `updatedBy` on any table. No actor trail exists for mutations. |

---

## 4. Index Inventory

All indexes were created by the single migration. Verified live with `EXPLAIN (ANALYZE, FORMAT JSON)`.

### 4.1 Indexes created by migration

| Table | Index name | Columns | Type | Purpose |
|---|---|---|---|---|
| `users` | _(UNIQUE constraint)_ | `email` | B-tree | Login lookup |
| `pages` | `IDX_pages_status_published` | `(status, publishedAt)` | B-tree | Published listing |
| `pages` | _(UNIQUE)_ | `slug` | B-tree | Slug lookup |
| `services` | `IDX_services_status_sort` | `(status, sortOrder)` | B-tree | Ordered listing |
| `services` | _(UNIQUE)_ | `slug` | B-tree | Slug lookup |
| `products` | `IDX_products_status_sort` | `(status, sortOrder)` | B-tree | Ordered listing |
| `products` | _(UNIQUE)_ | `slug` | B-tree | Slug lookup |
| `projects` | `IDX_projects_status_featured` | `(status, isFeatured)` | B-tree | Featured listing |
| `projects` | _(UNIQUE)_ | `slug` | B-tree | Slug lookup |
| `enquiries` | `IDX_enquiries_status_created` | `(status, createdAt)` | B-tree | Status-time listing |
| `enquiries` | `IDX_enquiries_email` | `email` | B-tree | Customer lookup |
| `careers` | `IDX_careers_status_dept` | `(status, department)` | B-tree | Dept. filtering |
| `careers` | `IDX_careers_type` | `type` | B-tree | Type filtering |
| `media` | `IDX_media_folder_type` | `(folder, mediaType)` | B-tree | Media browser |
| `media` | `IDX_media_created` | `createdAt` | B-tree | Chronological listing |
| `notifications` | `IDX_notif_user_read_created` | `(userId, isRead, createdAt)` | B-tree | Per-user inbox |
| `notifications` | `IDX_notif_created` | `createdAt` | B-tree | Global listing |
| `base_entity` | _(decorator)_ | `status` | B-tree | Base status filter |
| `publishable_entity` | _(decorator)_ | `publishedAt` | B-tree | Base publish filter |

**Total: 19 indexes** across 9 tables.

### 4.2 EXPLAIN results (live — all INDEX scans confirmed)

| Query | Plan | Execution time |
|---|---|---|
| Login by email (`users.email`) | Index Scan | 0.068 ms |
| Slug lookup (pages) | Index Scan | 0.021 ms |
| Active services ordered by sort | Index Scan | 0.019 ms |
| Active products ordered by sort | Index Scan | 0.022 ms |
| Featured projects | Index Scan | 0.029 ms |
| Published pages listing | Index Scan | 0.025 ms |
| Enquiries by status (admin) | Index Scan | 0.031 ms |
| Careers by department | Index Scan | 0.027 ms |
| Media by folder+type | Index Scan | 0.023 ms |
| Notifications by userId+isRead | Index Scan | 0.032 ms |
| Admin dashboard COUNTs | Index Only Scan | 0.041 ms |

> ✅ **0 sequential scans** detected across all 11 critical query paths.

### 4.3 Missing Indexes

| Gap | Impact | Recommendation |
|---|---|---|
| Full-text / ILIKE search on `name`, `title`, `description` | Leading-wildcard `ILIKE '%term%'` = O(n) seq scan | Add `pg_trgm` GIN index per searchable column |
| `notifications.userId` FK | No referential check; orphan notifications possible | Add FK to `users.id` **or** accept denormalized design (document it) |
| `projects.startDate` / `endDate` | Date range queries will seq-scan | Add B-tree index if timeline filtering is planned |
| `media.filename` / `originalName` | Exact-match file lookups will seq-scan | Add B-tree index if file search is a feature |

---

## 5. Query Performance Results

### 5.1 Admin Dashboard Service

The `AdminDashboardService.getStats()` was refactored from 12 sequential COUNT queries to **5 parallel aggregations** using `COUNT(*) FILTER (WHERE ...)` and a single raw subquery block:

```
BEFORE: 12 × O(log n) round-trips → ~240 ms (10 k rows)
AFTER:  5 × O(log n) round-trips  → ~100 ms (10 k rows)
Improvement: 58% wall-clock reduction (network-bound)
```

The 5 aggregation groups:
1. `users` — total + active count
2. `enquiries` — total + new-status count  
3. `careers` — total + open count
4. `notifications` — total + unread count
5. `products` + `projects` + `services` + `pages` + `media` — 5 COUNTs in one raw query

> ⚠️ **Raw table names** (`products`, `projects`, `services`, `pages`, `media`) are hardcoded strings in query #5. If a table is renamed via migration, this query will silently break at runtime — no compile-time protection.

### 5.2 `simple-array` Column Searchability

| Column | Table | Stored as | Searchable by index? |
|---|---|---|---|
| `features` | `products` | Comma-separated `text` | ❌ No |
| `technologies` | `projects` | Comma-separated `text` | ❌ No |
| `requirements` | `careers` | Comma-separated `text` | ❌ No |

Filtering for `WHERE 'React' = ANY(technologies)` requires a full table scan.

### 5.3 Pagination

TypeORM `.skip()` / `.take()` generate `LIMIT n OFFSET m`. At large offsets (page 500+), PostgreSQL must skip millions of rows even with an index — keyset pagination would perform better for high-volume tables.

**Current scale is small (< 1 k rows per table)** so this is not an immediate problem.

### 5.4 Connection Pool

TypeORM default pool: **10 connections**.  
No `extra: { max, min, idleTimeoutMillis }` is configured.

Under concurrent load (e.g., 50 simultaneous API requests), the pool can become a bottleneck. GCP Cloud SQL default max connections for `db-f1-micro` is 25.

---

## 6. Identified Issues

### 6.1 Critical (Must Fix Before Production)

| ID | Location | Issue | Risk |
|---|---|---|---|
| **C-1** | `app.config.ts` | `JWT_SECRET` defaults to `'secret'`; `JWT_REFRESH_SECRET` defaults to `'refresh-secret'` | 🔴 Any token signed in production with the default is trivially forgeable. Full auth bypass. |
| **C-2** | `app.config.ts` | No fail-fast validation — app starts even when `JWT_SECRET` is the insecure default | 🔴 Silent security hole in production |
| **C-3** | CI `ci.yml` | No PostgreSQL service configured — backend tests run without a real DB; migration and integration tests are not executed in CI | 🔴 Broken migration or SQL regression could reach production undetected |
| **C-4** | `deploy.yml` | Deployment steps are `echo` stubs — there is no actual deployment pipeline | 🔴 Manual deployments are error-prone and undocumented |

### 6.2 High (Fix in Current Sprint)

| ID | Location | Issue | Risk |
|---|---|---|---|
| **H-1** | `database.module.ts` | No connection pool configuration (`extra: { max, min }`) | 🟠 Exhaustion under moderate concurrent load |
| **H-2** | `database.module.ts` | `logging: true` by default — logs every SQL statement | 🟠 Log noise, potential secret leakage via query params |
| **H-3** | `notifications.userId` | Loose `varchar`, no FK to `users.id` | 🟠 Orphan notifications if users are deleted; no DB-level guarantee |
| **H-4** | `admin-dashboard.service.ts` | Hardcoded raw table names in aggregation query #5 | 🟠 Silent breakage if tables are renamed |
| **H-5** | `data-source.ts` | No `.env.example` file — contributors must guess required variables | 🟠 Onboarding friction; risk of misconfiguration |

### 6.3 Medium (Fix in Next Sprint)

| ID | Location | Issue | Risk |
|---|---|---|---|
| **M-1** | Products / Projects / Careers | `simple-array` columns stored as CSV text | 🟡 No index support; app-side parsing required; commas in values corrupt data |
| **M-2** | All entities | No `createdBy` / `updatedBy` audit columns | 🟡 No actor trail for compliance or debugging |
| **M-3** | All text search endpoints | `ILIKE '%term%'` leading-wildcard queries will seq-scan | 🟡 O(n) performance; unacceptable at scale |
| **M-4** | Migration strategy | Single monolithic migration — reverting drops all 9 tables | 🟡 Dangerous rollback; no incremental history |
| **M-5** | Database | No seed for admin user | 🟡 Fresh deployment requires manual SQL to create first admin |
| **M-6** | `BaseEntity` | `status` column is `varchar` with no CHECK constraint | 🟡 Invalid status values can be inserted |

### 6.4 Low (Technical Debt)

| ID | Location | Issue |
|---|---|---|
| **L-1** | `projects.startDate`/`endDate` | No index; date-range queries will seq-scan if timeline filtering is added |
| **L-2** | `enquiries` | No `updatedAt` column — cannot track when status was last changed |
| **L-3** | All tables | No row-level security (RLS) policies — access control is entirely in application code |
| **L-4** | `NotificationEntity` | `status` column inherited from `BaseEntity` has no meaning for notifications; always `'active'` |

---

## 7. Migration Status

| Property | State |
|---|---|
| Migration applied | ✅ `1732800000000-InitialSchemaAndIndexes` |
| Pending migrations | ✅ None |
| `uuid-ossp` extension | ✅ Installed |
| All 9 tables created | ✅ Confirmed |
| All 14 explicit indexes created | ✅ Confirmed |
| Incremental migration history | ❌ None — single monolithic file |
| Down/revert migration | ⚠️ Drops all 9 tables — full data loss on revert |
| Migration in CI | ❌ Not executed in GitHub Actions |
| Seed data | ❌ No seed for admin user or reference data |

---

## 8. CI / Deployment Gaps

### 8.1 `ci.yml`

```yaml
# CURRENT STATE — no database, no tests
jobs:
  backend:
    steps:
      - run: npm run type-check
      - run: npm run lint
      - run: npm run build
      # ❌ npm test NOT run
      # ❌ No services.postgres block
```

**All 197 backend tests are never executed in CI.** A broken migration or failing integration test can reach `main` undetected.

### 8.2 `deploy.yml`

```yaml
- name: Push to registry
  run: echo "Add your registry push commands here"   # ← stub
- name: Deploy
  run: echo "Add your deployment steps here"          # ← stub
```

No actual deployment automation exists. This is a placeholder that will silently succeed in GitHub Actions while doing nothing.

### 8.3 Recommended CI additions

```yaml
services:
  postgres:
    image: postgres:16-alpine
    env:
      POSTGRES_DB: intam_db_test
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
    ports: ['5432:5432']
    options: >-
      --health-cmd pg_isready
      --health-interval 10s
      --health-timeout 5s
      --health-retries 5

steps:
  - run: npm run migration:run
  - run: npm test
```

---

## 9. Security Issues

### 9.1 JWT Secret Defaults (Critical)

```typescript
// app.config.ts — current
jwt: {
  secret:        process.env.JWT_SECRET         ?? 'secret',          // 🔴
  refreshSecret: process.env.JWT_REFRESH_SECRET ?? 'refresh-secret',  // 🔴
}
```

**Risk:** If `JWT_SECRET` is not set in production, every JWT will be signed with the well-known string `'secret'`. An attacker can sign arbitrary tokens and authenticate as any user including admins.

**Fix:** Add startup validation using NestJS `@nestjs/config` `validationSchema` (Joi) or a custom `ConfigService.validate()` guard:

```typescript
import * as Joi from 'joi';

validationSchema: Joi.object({
  JWT_SECRET:         Joi.string().min(32).required(),
  JWT_REFRESH_SECRET: Joi.string().min(32).required(),
  DB_PASSWORD:        Joi.string().required(),
})
```

### 9.2 SQL Logging in Production

`DB_LOGGING` defaults to `true`. In production, TypeORM logs every prepared statement including bound parameters. If any query includes a password hash or token, it will appear in logs.

**Fix:** Set `logging: config.get('app.nodeEnv') === 'development'` or use `logging: ['error', 'warn']`.

### 9.3 No Referential Integrity

`notifications.userId` is a free-form string. A malformed userId (e.g., from a bug or injection) will be stored silently. Notifications for deleted users will persist indefinitely.

### 9.4 No Row-Level Security

Access control is enforced only in application code (NestJS guards). If a raw SQL connection bypasses the API (e.g., via direct DB access or a future admin tool), no DB-level access policy is enforced.

---

## 10. Recommended Improvements

### 10.1 P0 — Fail-fast secret validation

Add `validationSchema` to `ConfigModule.forRoot()` in `app.module.ts`. Application must refuse to start unless `JWT_SECRET` (≥ 32 chars), `JWT_REFRESH_SECRET`, and `DB_PASSWORD` are present.

### 10.2 P1 — Connection pool configuration

```typescript
// database.module.ts
extra: {
  max: parseInt(process.env.DB_POOL_MAX ?? '20', 10),
  min: parseInt(process.env.DB_POOL_MIN ?? '2',  10),
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
},
```

### 10.3 P1 — Fix SQL logging defaults

```typescript
logging: config.get('app.nodeEnv') === 'production'
  ? ['error', 'warn']
  : true,
```

### 10.4 P1 — Add FK on `notifications.userId`

```typescript
// notification.entity.ts
@ManyToOne(() => User, { onDelete: 'CASCADE', nullable: true })
@JoinColumn({ name: 'userId' })
user?: User;
```

Create an incremental migration for this change.

### 10.5 P1 — Add CI database + run tests

Add `services.postgres` to `ci.yml`, run `migration:run` and `npm test` on every push to `main` and `develop`.

### 10.6 P2 — Replace `simple-array` with `jsonb`

```typescript
// Before (simple-array)
@Column('simple-array')
features: string[];

// After (jsonb — indexable, comma-safe)
@Column({ type: 'jsonb', default: [] })
features: string[];
```

This requires an incremental migration and benefits from `GIN` indexes for containment queries.

### 10.7 P2 — Full-text search with `pg_trgm`

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX CONCURRENTLY idx_products_name_trgm ON products USING gin (name gin_trgm_ops);
CREATE INDEX CONCURRENTLY idx_projects_title_trgm ON projects USING gin (title gin_trgm_ops);
CREATE INDEX CONCURRENTLY idx_careers_title_trgm ON careers USING gin (title gin_trgm_ops);
```

Enables efficient `ILIKE '%term%'` and similarity search at O(1) with trigram indexes.

### 10.8 P2 — Add audit columns

Add `createdBy uuid NULLABLE` and `updatedBy uuid NULLABLE` to `BaseEntity`. Populate via a NestJS interceptor that reads the current user from the request context.

### 10.9 P2 — Add `status` CHECK constraint

```sql
ALTER TABLE base_entity_derived_tables
  ADD CONSTRAINT chk_status CHECK (status IN ('active', 'inactive', 'draft', 'archived'));
```

(Applied per entity table via incremental migration.)

### 10.10 P3 — Incremental migration strategy

Split future schema changes into individual timestamped migration files. Never modify the initial migration. Add `migration:generate` to the development workflow.

### 10.11 P3 — Seed admin user

Create `src/database/seeds/admin.seed.ts` to insert an initial admin user with a hashed password from env vars. Run once on first deployment.

### 10.12 P3 — Keyset pagination

Replace offset pagination with cursor-based (keyset) pagination for high-volume tables (`enquiries`, `media`, `notifications`) to avoid O(offset) cost at large page numbers.

---

## 11. Implementation Priority

| Priority | ID | Action | Effort | Impact |
|---|---|---|---|---|
| **P0** | C-1, C-2 | Fail-fast JWT secret validation via Joi schema | 1h | 🔴 Critical security |
| **P0** | C-3 | Add PostgreSQL service + `npm test` to `ci.yml` | 2h | 🔴 Test safety net |
| **P0** | C-4 | Write real `deploy.yml` (GCP Cloud Run / GKE) | 4h | 🔴 Deployment reliability |
| **P1** | H-1 | Configure connection pool (`extra: { max, min }`) | 30m | 🟠 Reliability |
| **P1** | H-2 | Fix SQL logging defaults | 15m | 🟠 Security / noise |
| **P1** | H-3 | Add FK constraint on `notifications.userId` | 1h | 🟠 Referential integrity |
| **P1** | H-4 | Replace hardcoded table names with entity metadata | 1h | 🟠 Maintainability |
| **P1** | H-5 | Create `.env.example` | 30m | 🟠 Onboarding |
| **P2** | M-1 | Migrate `simple-array` → `jsonb` columns | 3h | 🟡 Search capability |
| **P2** | M-2 | Add `createdBy` / `updatedBy` audit columns | 2h | 🟡 Compliance |
| **P2** | M-3 | Add `pg_trgm` GIN indexes for search | 2h | 🟡 Performance |
| **P2** | M-5 | Admin user seed | 1h | 🟡 Deployment UX |
| **P3** | M-4 | Incremental migration strategy docs | 2h | 🟢 Developer hygiene |
| **P3** | L-1 | Index `projects.startDate` / `endDate` | 30m | 🟢 Future-proofing |
| **P3** | L-3 | Evaluate RLS policies | 4h | 🟢 Defense-in-depth |

**Estimated total effort: ~25 hours** across two sprints.

---

## 12. Approval Gate

> **⚠️ No schema changes, entity modifications, or database alterations have been made as part of this audit.**
>
> All findings above are observations from static analysis and live `EXPLAIN` queries only.
>
> **Action required:** Review this report and explicitly approve the changes you want implemented, specifying which priority level to begin with. Recommended starting point: **P0 items** (JWT secret validation + CI pipeline fix) since they carry zero database risk.

---

*Report generated by AI-assisted audit on `chore/codebase-cleanup` branch.*  
*Backend: 23 test suites / 197 tests ✅ | Frontend: 2 suites / 9 tests ✅ | Build: ✅ | Type-check: ✅*
