# INTAM SOLUTIONS — Production Database Configuration Verification Report

> **Role:** Senior Google Cloud Platform Architect & NestJS Backend Engineer  
> **Reference Document:** `backend/docs/production-database-setup.md`  
> **Audited Branch:** `bhuvi` (commit `228a042`)  
> **Status:** Inspection Complete — **Awaiting Approval Before Modifying Source Code**

---

## Executive Summary

A deep line-by-line audit of the NestJS + TypeORM backend, Docker configuration, GitHub Actions workflows, and `backend/docs/production-database-setup.md` revealed **11 critical/high deployment blockers** where the documented architecture either diverges from the actual source code or relies on invalid assumptions about Node.js module loading, Google Cloud Run, Cloud SQL, and npm lockfile behavior.

If deployed to Google Cloud Run in its current state (`228a042`), **both the Cloud Run migration job and the Cloud Run service revision would fail to start**.

| Phase | Area | Status | Critical / High Blockers Found |
| :--- | :--- | :--- | :--- |
| **Phase 1** | Database Connection & TypeORM | ⚠️ Partial | Missing `DB_PORT` crashes startup on Unix socket; SSL not guarded for Unix sockets; production `DB_LOGGING=false` suppresses `['error', 'warn']` in `DatabaseModule`; no standalone `database.config.ts`. |
| **Phase 2** | Secret Manager Integration | ❌ Broken | `sm://` is not a native Cloud Run feature; custom `resolveSecrets()` runs **after** `data-source.ts` top-level validation; `@google-cloud/secret-manager` is **not installed** in `package.json`; TypeORM CLI bypasses `main.ts`. |
| **Phase 3** | Database Permissions | ⚠️ Over-privileged | Single `intam_app` user is granted DDL (`CREATE ON SCHEMA public`); migrations require table ownership and `uuid-ossp` extension privileges (`intam_migration` separation needed). |
| **Phase 4** | Cloud SQL Networking | ❌ Incomplete | Private-IP-only Cloud SQL (`--no-assign-ip`) cannot be reached by Cloud Run `--add-cloudsql-instances` without VPC egress/connector and Private Services Access peering. |
| **Phase 5** | Connection Pooling | ⚠️ Over-allocated | Document assumes `db-g1-small` supports ~100 connections; actual GCP default for `db-g1-small` is **50** (~45 usable), which is exceeded by `10 instances × 5 + 5 migration = 55`. |
| **Phase 6** | CI/CD & Container Build | ❌ Broken | `npm ci` fails with `EUSAGE` (lockfile generated with `--legacy-peer-deps`); `node node_modules/.bin/typeorm` fails on Alpine (`.bin/typeorm` is a `/bin/sh` wrapper); `gcloud run jobs create` lacks idempotency; `ci.yml` runs zero tests; static `GCP_SA_KEY` used instead of WIF. |

---

## Detailed Phase-by-Phase Audit

### PHASE 1 — DATABASE CONNECTION

**Files Inspected:**
- `backend/src/database/database.module.ts`
- `backend/src/database/data-source.ts`
- `backend/src/config/app.config.ts`
- `backend/package.json`

| Check | Requirement | Actual Implementation | Verdict |
| :--- | :--- | :--- | :--- |
| **1.1** | PostgreSQL connection via TCP (local dev) | `data-source.ts` lines 76–80 pass `host`, `port`, `database`, `username`, `password` to `pg`. Verified working locally against PostgreSQL. | ✅ Verified |
| **1.2** | Cloud SQL Unix socket support for Cloud Run | `pg` supports Unix domain sockets when `host` is set to `/cloudsql/PROJECT:REGION:INSTANCE`. **However**, `data-source.ts` line 34 requires `DB_PORT` in `process.env`, and `deploy.yml` omits `DB_PORT` in both `migrate` and `deploy` jobs, causing an immediate startup crash (`Missing required environment variables: DB_PORT`). | ❌ Fails in Cloud Run |
| **1.3** | Correct handling of `DB_HOST` and `DB_PORT` | `data-source.ts` line 77 executes `port: parseInt(process.env.DB_PORT!, 10)`. When `DB_HOST` is a Cloud SQL socket path (`/cloudsql/...`), `DB_PORT` should default to `5432` rather than throwing if omitted. Also, if `DB_SSL=true` is accidentally set alongside a `/cloudsql/...` socket path, `pg` fails because SSL is unsupported over Unix domain sockets. | ⚠️ Needs Socket Guard |
| **1.4** | Connection pool configuration | `data-source.ts` lines 95–96 configure `extra.max` (default `5` in prod, `20` in dev) and `extra.min` (default `1`). | ✅ Verified |
| **1.5** | Connection timeout | `data-source.ts` line 98 configures `connectionTimeoutMillis: parseInt(process.env.DB_CONN_TIMEOUT ?? '5000', 10)`. | ✅ Verified |
| **1.6** | Idle timeout | `data-source.ts` line 97 configures `idleTimeoutMillis: parseInt(process.env.DB_IDLE_TIMEOUT ?? '30000', 10)`. | ✅ Verified |
| **1.7** | Statement timeout | `data-source.ts` lines 101–103 pass `options: '-c statement_timeout=...'`. While functional for direct PostgreSQL sessions, `node-postgres` (`pg`) natively supports `statement_timeout: number` (and `query_timeout: number`) directly in `extra` (`PoolConfig`), which is safer and compatible with PgBouncer/transaction poolers that reject startup `options`. | ⚠️ Suboptimal |
| **1.8** | Production synchronization protection | Double-guarded in `data-source.ts` line 109 (`process.env.DB_SYNC === 'true' && !isProduction`) and `database.module.ts` lines 31–32 (`config.get<boolean>('app.database.sync', false) && config.get<string>('app.nodeEnv') !== 'production'`). | ✅ Verified |
| **1.9** | Production SQL logging configuration | **Contradiction between `data-source.ts` and `database.module.ts`:** `data-source.ts` lines 114–116 always enable `['error', 'warn']` in production. However, `database.module.ts` lines 28–30 override `logging` with `config.get('app.database.logging') ? (...) : false`. Because `deploy.yml` line 179 sets `DB_LOGGING=false`, `app.database.logging` is `false`, so `database.module.ts` sets `logging: false` — **silencing database `error` and `warn` logs in production**. | ❌ Bug in `database.module.ts` |
| **1.10** | Config file structure (`database.config.ts`) | There is no `backend/src/config/database.config.ts`. Database config is split between `data-source.ts` (reads `process.env` at module import time) and `app.config.ts` (exposes only 7 fields under `app.database`, missing pool/SSL/timeout fields). | ⚠️ Inconsistent |

---

### PHASE 2 — SECRET MANAGER

**Files Inspected:**
- `backend/src/config/secrets.ts`
- `backend/src/main.ts`
- `backend/src/app.module.ts`
- `backend/src/database/data-source.ts`
- `backend/package.json`

| Check | Question / Verification | Finding | Verdict |
| :--- | :--- | :--- | :--- |
| **2.1** | Does the `sm://` resolver actually exist? | Yes, `backend/src/config/secrets.ts` defines `resolveSecrets()`, and `backend/src/main.ts` line 16 calls `await resolveSecrets()`. | ✅ File Exists |
| **2.2** | Is `sm://` a native Cloud Run feature? | **No.** Cloud Run does not recognize `sm://` URIs. Instead, Cloud Run has a native Secret Manager integration (`--set-secrets=VAR=SECRET:VERSION`) that injects resolved secret payloads directly into `process.env` before the container entrypoint starts. | ❌ Redundant Custom Resolver |
| **2.3** | Does secret resolution occur before NestJS and DataSource initialization? | **NO — CRITICAL BUG.** NestJS compiles to CommonJS (`"module": "commonjs"`). In `src/main.ts`, `import { AppModule } from './app.module'` (line 7) executes synchronously when `dist/main.js` is loaded — **before `bootstrap()` and `await resolveSecrets()` (line 16) ever run**. Importing `AppModule` synchronously imports `DatabaseModule` $\rightarrow$ `data-source.ts`. At import time, `data-source.ts`: (1) checks `jwtSecret.length < 32` on the unresolved `"sm://..."` string (and crashes if the URI is $<32$ chars), and (2) bakes the unresolved `"sm://..."` strings into `dataSourceOptions` (`host`, `username`, `password`). | ❌ Broken Execution Order |
| **2.4** | Is `@google-cloud/secret-manager` installed and available in production? | **NO — CRITICAL BUG.** `secrets.ts` line 42 runs `require('@google-cloud/secret-manager')`, which is **not listed in `dependencies` or `devDependencies` of `backend/package.json`**. Calling `resolveSecrets()` with any `sm://` variable in production will throw `MODULE_NOT_FOUND`. Furthermore, the comment in `secrets.ts` line 16 falsely states it is a `devDependency`, whereas `Dockerfile.backend` line 23 runs `npm ci --omit=dev`. | ❌ Missing Package |
| **2.5** | Does TypeORM CLI (`migration:run`) resolve `sm://` secrets? | **NO.** TypeORM CLI loads `dist/database/data-source.js` directly and never executes `dist/main.js`, so `resolveSecrets()` is never called during migrations. | ❌ Broken for Migrations |
| **2.6** | Are secret values ever logged? | `secrets.ts` line 66 logs only the variable key and secret resource path (`[SecretManager] Resolved ${key} from ${name}`), never the secret payload. `GlobalExceptionFilter` also strips raw SQL errors. | ✅ Verified |
| **2.7** | Do missing secrets cause startup failure? | Yes, `data-source.ts` lines 33–57 enforce required variables and 32-character distinct `JWT_SECRET` / `JWT_REFRESH_SECRET` in production. | ✅ Verified |
| **2.8** | Does local development work without Secret Manager? | Yes, `resolveSecrets()` returns immediately when `NODE_ENV !== 'production'`. | ✅ Verified |

> [!IMPORTANT]
> **Architectural Recommendation (Phase 2):**  
> Remove the custom `sm://` resolver (`backend/src/config/secrets.ts`) and its invocation in `backend/src/main.ts`, and update `.env.example` and `docs/production-database-setup.md` to rely exclusively on **native Cloud Run Secret Manager environment-variable injection** (`--set-secrets`). Note that `.github/workflows/deploy.yml` lines 126 and 167–174 **already** use native `--set-secrets` / `secrets:` mounting, making `src/config/secrets.ts` both broken and completely unnecessary.

---

### PHASE 3 — DATABASE PERMISSIONS

**Reviewed:** `backend/docs/production-database-setup.md` (Section 2.2), `backend/src/database/migrations/*`, `.github/workflows/deploy.yml`

1. **Current Permission Flaw:**
   - Section 2.2 of `docs/production-database-setup.md` creates a single user `intam_app` and grants `GRANT CREATE ON SCHEMA public TO intam_app;` so the same user can run both migrations and runtime queries.
   - Granting DDL privileges (`CREATE` on `public`, table ownership) to the runtime application user (`intam_app`) violates the principle of least privilege: any SQL injection or compromised dependency in the runtime container could drop tables, alter schemas, or create malicious triggers.
   - Conversely, a strictly DML-only user cannot run `CREATE EXTENSION IF NOT EXISTS "uuid-ossp"` (in `1732800000000-InitialSchemaAndIndexes.ts`), `CREATE TYPE`, `CREATE TABLE`, `ALTER TABLE`, or `CREATE INDEX`.
   - Additionally, `1733100000000-AddCareerStatusCreatedIndex.ts` contains an inaccurate comment (lines 29, 36–39) claiming it uses `CREATE INDEX CONCURRENTLY` outside a TypeORM transaction wrapper, whereas line 41 actually runs `CREATE INDEX IF NOT EXISTS` inside TypeORM's default transaction (TypeORM only disables the transaction wrapper when `transaction = false` is declared on the `MigrationInterface` class).

2. **Recommended Two-Role Architecture (No Production Changes Executed Without Approval):**
   - **`intam_migration` (DDL Role — used ONLY by the Cloud Run Migration Job):**
     - Granted `CREATE, USAGE ON SCHEMA public` and ownership of all application tables, types, and sequences.
     - Pre-provision `CREATE EXTENSION IF NOT EXISTS "uuid-ossp";` as `postgres` (or grant `cloudsqlsuperuser` to `intam_migration` during setup).
     - Stored in Secret Manager as `db-migration-user` and `db-migration-password`.
   - **`intam_app` (DML-Only Role — used by the Cloud Run Runtime Service):**
     - Granted only `CONNECT ON DATABASE intam_db`, `USAGE ON SCHEMA public`, `SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public`, and `USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public`.
     - Explicitly revoke public DDL: `REVOKE CREATE ON SCHEMA public FROM PUBLIC; REVOKE CREATE ON SCHEMA public FROM intam_app;`
     - Ensure future objects created by `intam_migration` are automatically accessible to `intam_app`:
       ```sql
       ALTER DEFAULT PRIVILEGES FOR ROLE intam_migration IN SCHEMA public
         GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO intam_app;
       ALTER DEFAULT PRIVILEGES FOR ROLE intam_migration IN SCHEMA public
         GRANT USAGE, SELECT ON SEQUENCES TO intam_app;
       ```

---

### PHASE 4 — CLOUD SQL NETWORKING

**Reviewed:** `backend/docs/production-database-setup.md` (Sections 1 & 2), `.github/workflows/deploy.yml`

1. **Private IP + Cloud SQL Auth Proxy Unix Socket Prerequisite Gap:**
   - `docs/production-database-setup.md` Section 2.1 provisions Cloud SQL with `--no-assign-ip --network=default` (**Private IP only, no Public IP**).
   - When a Cloud SQL instance has **only a Private IP**, Cloud Run's built-in Cloud SQL Auth Proxy (`--add-cloudsql-instances` / `--set-cloudsql-instances`) **cannot route traffic to the Cloud SQL private IP unless the Cloud Run service and Cloud Run job are configured with VPC egress** (either **Direct VPC Egress** via `--network=default --subnet=default --vpc-egress=private-ranges-only` or a **Serverless VPC Access Connector** via `--vpc-connector`).
   - Currently, `.github/workflows/deploy.yml` (lines 121–131 and 157–184) omits `--network`/`--subnet`/`--vpc-egress` (and `--vpc-connector`). Against a `--no-assign-ip` Cloud SQL instance, the Unix socket at `/cloudsql/PROJECT:REGION:INSTANCE` will fail to establish a backend connection.

2. **Missing GCP VPC Peering Prerequisite (Private Services Access):**
   - `gcloud sql instances create ... --no-assign-ip --network=default` fails unless **Private Services Access** has been enabled on the VPC first:
     1. Enable `servicenetworking.googleapis.com`.
     2. Allocate an internal IPv4 range (`gcloud compute addresses create google-managed-services-default --global --purpose=VPC_PEERING --prefix-length=16 --network=default`).
     3. Create the VPC peering connection (`gcloud services vpc-peerings connect --service=servicenetworking.googleapis.com --ranges=google-managed-services-default --network=default`).

3. **Service Account IAM Roles Verification:**
   - The Cloud Run runtime service account (`cloudrun-sa@...`) and migration job service account require:
     - `roles/cloudsql.client` (to connect via Cloud SQL Auth Proxy socket)
     - `roles/secretmanager.secretAccessor` (bound per-secret: `intam_app` secrets for runtime SA; `intam_migration` secrets for migration SA)

---

### PHASE 5 — CONNECTION POOLING

**Formula:**

$$\text{Total Connections} = (\text{DB\_POOL\_MAX} \times \text{MAX\_INSTANCE\_COUNT}) + \text{Migration Job Connections} + \text{Reserved Superuser Connections}$$

1. **Verification of Current Numbers:**
   - Configured in `deploy.yml` line 179–181:
     - `DB_POOL_MAX = 5`
     - `MAX_INSTANCE_COUNT (--max-instances) = 10`
     - Active runtime pool demand = $5 \times 10 = 50$ connections.
     - During deployment, the Cloud Run migration job (`DB_POOL_MAX=5` default in `data-source.ts`) or overlapping revision scale-up can add $+5$ connections $\rightarrow$ **55 connections**.
2. **Incorrect Assumption in Documentation (`db-g1-small` capacity):**
   - `docs/production-database-setup.md` Section 5.1 states: *"Cloud SQL `db-g1-small` supports ~100 concurrent connections."*
   - **Fact Check:** In Google Cloud SQL for PostgreSQL, default `max_connections` scales by instance memory:
     - `db-f1-micro` (0.6 GB RAM): **25** `max_connections`
     - `db-g1-small` (1.7 GB RAM): **50** `max_connections` (with 3–5 reserved for Cloud SQL superuser/maintenance $\rightarrow$ **~45 usable client connections**)
     - `db-custom-1-3840` (3.75 GB RAM): **100** `max_connections`
   - Therefore, $5 \times 10 = 50$ (plus migration job connections) **exceeds the 45 usable connections of a default `db-g1-small` instance**, risking `SQLSTATE 53300 (too_many_connections)` under peak traffic or during deployments.
3. **Incorrect Comment on Cloud Run Concurrency:**
   - `data-source.ts` line 90 and `.env.example` line 31 state: *"Cloud Run default: 1 concurrent request/instance"*.
   - **Fact Check:** Cloud Run defaults to **80 concurrent requests per container instance** (`--concurrency=80`) when `--cpu >= 1`. In Node.js, 1 instance handles up to 80 concurrent HTTP requests on a single event loop and multiplexes their database queries across the `DB_POOL_MAX` pool.
4. **Required Adjustment:**
   - If using `db-g1-small` (default 50 max connections, ~45 usable): set `DB_POOL_MAX=4` and `--max-instances=8` ($4 \times 8 = 32$ runtime connections, leaving 13 connections headroom for migrations and admin sessions), **or** set `--database-flags=max_connections=100` on the Cloud SQL instance / upgrade to `db-custom-1-3840`.
   - Set `DB_POOL_MAX=1` on the migration Cloud Run Job (migrations run sequentially on a single `QueryRunner` connection).

---

### PHASE 6 — CI/CD, DOCKERFILE & HEALTH CHECKS

**Files Inspected:**
- `.github/workflows/ci.yml`
- `.github/workflows/deploy.yml`
- `infrastructure/docker/Dockerfile.backend`
- `backend/src/health/health.controller.ts`
- `backend/package.json`
- `backend/package-lock.json`

| Check | Area | Finding | Verdict |
| :--- | :--- | :--- | :--- |
| **6.1** | `npm ci` lockfile integrity (`ci.yml`, `deploy.yml`, `Dockerfile.backend`) | **CRITICAL BLOCKER:** Running `npm ci --dry-run` in `backend/` currently fails with `npm error code EUSAGE: Missing: webpack@5.113.0, mime-db@1.54.0... from lock file` because `package-lock.json` was generated using `npm install --legacy-peer-deps`. Every `npm ci` step in `ci.yml`, `deploy.yml`, and `Dockerfile.backend` will fail until `package-lock.json` is regenerated cleanly without `--legacy-peer-deps`. | ❌ Fails Build |
| **6.2** | PostgreSQL integration tests in `ci.yml` | `.github/workflows/ci.yml` only runs `type-check`, `lint`, and `build`. It does **not** provision a PostgreSQL service container, run migrations, or run `npm test` on Pull Requests or `develop` pushes. | ❌ Missing in `ci.yml` |
| **6.3** | Production migration job command in `deploy.yml` | **CRITICAL BLOCKER:** `deploy.yml` lines 128–129 configure the Cloud Run Job with `--command "node" --args "node_modules/.bin/typeorm,migration:run,-d,dist/database/data-source.js"`. On Linux/Alpine, `node_modules/.bin/typeorm` is a **`#!/bin/sh` shell script wrapper**, not a JS file! Passing it to `node` crashes with `SyntaxError: Unexpected token`. The correct JS entrypoint for `node` is `./node_modules/typeorm/cli.js`. | ❌ Crashes Migration Job |
| **6.4** | Cloud Run migration job idempotency & cleanup | `deploy.yml` line 121 runs `gcloud run jobs create migrate-${{ github.sha }}`. Re-running a workflow for the same commit fails with `ALREADY_EXISTS`, and old jobs accumulate indefinitely. Should use `gcloud run jobs deploy intam-db-migrate ... --execute-now --wait`. | ❌ Non-Idempotent |
| **6.5** | Missing `DB_PORT` in `deploy.yml` | Neither the `migrate` job (line 125) nor the `deploy` step (lines 165–179) sets `DB_PORT=5432`, causing `data-source.ts` line 38 to throw `Missing required environment variables: DB_PORT`. | ❌ Crashes on Startup |
| **6.6** | Conflicting `env_vars` vs `--set-env-vars` in `deploy.yml` | `deploy.yml` lines 165–166 pass `env_vars: NODE_ENV=production` to `deploy-cloudrun@v2`, and line 179 also passes `--set-env-vars=DB_POOL_MAX=5,...` inside `flags:`. Passing `--set-env-vars` in `flags` overrides the action's `env_vars` flag. All non-secret env vars (`NODE_ENV`, `DB_PORT`, `DB_POOL_MAX`, `DB_POOL_MIN`, `DB_STATEMENT_TIMEOUT`, `DB_SYNC`, `DB_LOGGING`, `ALLOWED_ORIGINS`) should be consolidated in `env_vars:`. | ❌ Env Var Override Bug |
| **6.7** | `cross-env` in `migration:run:prod` (`package.json`) | `package.json` line 25 defines `"migration:run:prod": "cross-env NODE_ENV=production typeorm ..."`. However, `cross-env` is in `devDependencies` (line 70) and is stripped by `npm ci --omit=dev` in `Dockerfile.backend`. | ⚠️ Fails in Prod Container |
| **6.8** | Authentication in GitHub Actions (`GCP_SA_KEY` vs WIF) | `deploy.yml` lines 84, 113, 152 use a long-lived JSON key (`credentials_json: ${{ secrets.GCP_SA_KEY }}`). Must be upgraded to **Workload Identity Federation (WIF)** (`workload_identity_provider` + `service_account`) with `permissions: id-token: write`. | ⚠️ Security Risk |
| **6.9** | Post-deployment health check & rollback | `deploy.yml` has no post-deploy verification step querying `GET /api/v1/health/ready` on the Cloud Run service URL and no automated traffic rollback step if the check fails. | ❌ Missing in `deploy.yml` |
| **6.10** | `HealthController` disk check on Cloud Run | `backend/src/health/health.controller.ts` line 46 runs `this.disk.checkStorage('disk', { thresholdPercent: 0.9, path: '/' })` on `GET /api/v1/health`, which is unreliable on Cloud Run's in-memory `tmpfs` root mount and fails on Windows (`path: '/'`). Furthermore, `@nestjs/terminus` requires `@nestjs/axios` or specific indicators depending on configuration; keeping `/health` focused on `db.pingCheck` + `memory` avoids container virtual-fs false alarms. | ⚠️ Fragile on Cloud Run |

---

## Summary Sections

### 1. Verified Configurations (Working as Documented)
- **Double-guarded `synchronize: false` in production:** Enforced in both `data-source.ts` (line 109) and `database.module.ts` (lines 31–32).
- **Parameterized queries & SQL injection protection:** All repository and `QueryBuilder` queries use `$1` parameterization; `AdminDashboardService` uses `metadata.tableName`.
- **Global DTO validation pipe:** `main.ts` lines 34–41 enforce `whitelist: true`, `forbidNonWhitelisted: true`, and `transform: true`.
- **Centralized PostgreSQL exception mapping:** `GlobalExceptionFilter` (`http-exception.filter.ts`) maps SQLSTATE codes (`23505`, `22P02`, `23503`, `23502`, `23514`, `57014`, `53300`, `40001`, `40P01`) to safe HTTP responses without leaking SQL or stack traces.
- **Transaction wrapper:** `TransactionService` (`common/services/transaction.service.ts`) provides atomic `run()` and `runSerializable()` helpers.
- **Liveness and readiness endpoints:** `GET /api/v1/health/live` and `GET /api/v1/health/ready` are `@Public()` and properly separate process liveness from database readiness (`pingCheck` with 3000ms timeout).
- **Non-root container execution:** `Dockerfile.backend` creates and runs as `nestjs:nodejs` (UID/GID 1001).
- **`.gitignore` protection:** `.env`, `.env.local`, `.env.production`, `.env.staging` are git-ignored and excluded from git history.

### 2. Missing Implementations
1. **Clean `package-lock.json` in sync with `package.json`:** Standard `npm ci` currently fails with `EUSAGE`.
2. **Unix socket safety in `data-source.ts`:** Defaulting `DB_PORT` to `'5432'` when `DB_HOST` is a `/cloudsql/...` socket path and disabling `ssl` when connecting via Unix socket.
3. **VPC networking flags in `deploy.yml`:** Missing `--network`, `--subnet`, and `--vpc-egress=private-ranges-only` for private-IP Cloud SQL connectivity.
4. **PostgreSQL integration test job in `.github/workflows/ci.yml`:** PRs are not currently running `migration:run` or `npm test`.
5. **Post-deployment health check & rollback step in `.github/workflows/deploy.yml`.**
6. **Least-privilege two-user SQL setup (`intam_migration` vs `intam_app`)** in `docs/production-database-setup.md` and `deploy.yml`.

### 3. Incorrect Assumptions Identified
1. **Assumption:** `sm://` environment variables can be resolved in `main.ts` before `data-source.ts` runs.  
   **Reality:** CommonJS `import { AppModule } from './app.module'` evaluates `data-source.ts` synchronously at module load time before `bootstrap()` / `resolveSecrets()` executes, and `@google-cloud/secret-manager` is not installed. Cloud Run natively injects Secret Manager secrets into `process.env` without any `sm://` code.
2. **Assumption:** Cloud SQL `db-g1-small` supports ~100 concurrent connections.  
   **Reality:** `db-g1-small` defaults to **50** `max_connections` (~45 usable after reserved superuser slots).
3. **Assumption:** Cloud Run handles 1 concurrent request per instance by default.  
   **Reality:** Cloud Run defaults to 80 concurrent requests per instance (`--concurrency=80`).
4. **Assumption:** `node node_modules/.bin/typeorm` can be executed in the Cloud Run Migration Job.  
   **Reality:** `node_modules/.bin/typeorm` on Linux is a `/bin/sh` script; passing it to `node` throws `SyntaxError`. Must use `node ./node_modules/typeorm/cli.js`.
5. **Assumption:** Setting `DB_LOGGING=false` in production keeps `['error', 'warn']` logging enabled.  
   **Reality:** `database.module.ts` line 28 checks `config.get('app.database.logging')` first and sets `logging: false` when `DB_LOGGING=false`, overriding `data-source.ts`.

### 4. Security Improvements Required
1. **Replace static `GCP_SA_KEY` with Workload Identity Federation (WIF)** in `.github/workflows/deploy.yml` (`workload_identity_provider` + `service_account` with `id-token: write`).
2. **Separate `intam_migration` (DDL) and `intam_app` (DML-only) database users** so the running Cloud Run service cannot execute DDL (`CREATE`, `ALTER`, `DROP`).
3. **Separate Cloud Run Service Accounts (or secret bindings)** so the runtime service cannot read `db-migration-password`.
4. **Remove custom `src/config/secrets.ts`** and use native Cloud Run Secret Manager injection (`--set-secrets`).

### 5. Required GCP Configuration
1. **Enable APIs:** `run.googleapis.com`, `sqladmin.googleapis.com`, `secretmanager.googleapis.com`, `artifactregistry.googleapis.com`, `servicenetworking.googleapis.com`, `iamcredentials.googleapis.com`.
2. **Configure Private Services Access on VPC (`default`):** Allocate internal IP range and connect `servicenetworking.googleapis.com` VPC peering before creating a `--no-assign-ip` Cloud SQL instance.
3. **Create Cloud SQL Instance & Databases:** Create `intam-prod` (PostgreSQL 16), database `intam_db`, pre-install `uuid-ossp`, and create two users: `intam_migration` (table owner / DDL) and `intam_app` (DML-only).
4. **Create Secret Manager Secrets:**
   - `db-host` (`/cloudsql/PROJECT:asia-south1:intam-prod`)
   - `db-name` (`intam_db`)
   - `db-user` (`intam_app`) & `db-password`
   - `db-migration-user` (`intam_migration`) & `db-migration-password`
   - `jwt-secret` ($\ge 32$ chars) & `jwt-refresh-secret` ($\ge 32$ chars, distinct)
   - `smtp-password`
5. **Configure Workload Identity Pool & Provider** for GitHub repository `Harabhuvi/intam_offical`.

### 6. Required GitHub Actions Configuration
Configure the following GitHub Actions Secrets / Variables for `Harabhuvi/intam_offical`:
- `GCP_PROJECT_ID`: GCP project ID
- `GCP_WIF_PROVIDER`: `projects/<PROJECT_NUMBER>/locations/global/workloadIdentityPools/<POOL>/providers/<PROVIDER>`
- `GCP_DEPLOY_SA`: Deployer service account email used by GitHub Actions via WIF
- `GCP_CLOUDRUN_RUNTIME_SA`: Runtime service account email (`intam_app` secret accessor + `cloudsql.client`)
- `GCP_CLOUDRUN_MIGRATE_SA`: Migration job service account email (`intam_migration` secret accessor + `cloudsql.client`)
- `CLOUD_SQL_CONNECTION_NAME`: `<PROJECT_ID>:asia-south1:intam-prod`
- `ALLOWED_ORIGINS`: `https://intamsolutions.com`

### 7. Exact Files That Need Modification (Upon Approval)

| Priority | File Path | Planned Modification |
| :--- | :--- | :--- |
| **P0** | `backend/package.json` & `backend/package-lock.json` | Remove unused `jest-util` manual pin if unneeded, regenerate `package-lock.json` cleanly without `--legacy-peer-deps` so `npm ci` succeeds in Docker and GitHub Actions; fix `migration:run:prod` to not depend on dev-only `cross-env`. |
| **P0** | `backend/src/database/data-source.ts` | Default `DB_PORT` to `'5432'` (do not require `DB_PORT` when `DB_HOST` is a `/cloudsql/...` socket); disable `ssl` when `DB_HOST` starts with `/`; add native `statement_timeout` number to `extra`. |
| **P0** | `backend/src/database/database.module.ts` | Fix production `logging` override so `NODE_ENV=production` always logs `['error', 'warn']` even when `DB_LOGGING=false`; pass all runtime config fields consistently. |
| **P0** | `backend/src/main.ts` & `backend/src/config/secrets.ts` | Remove broken custom `sm://` resolver (`secrets.ts`) and its call in `main.ts` in favor of native Cloud Run Secret Manager injection. |
| **P0** | `.github/workflows/deploy.yml` | Fix migration job command to `node ./node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js`; use idempotent `gcloud run jobs deploy intam-db-migrate --execute-now --wait`; use `db-migration-user`/`db-migration-password` for migrations; consolidate `env_vars` including `DB_PORT=5432`; add VPC egress flags; switch to Workload Identity Federation (WIF); add post-deploy `/api/v1/health/ready` verification and automatic rollback on failure. |
| **P1** | `.github/workflows/ci.yml` | Add PostgreSQL 16 service container, `migration:run`, and `npm test -- --forceExit` to the `backend` CI job on Pull Requests and branch pushes. |
| **P1** | `backend/src/health/health.controller.ts` | Remove fragile `disk.checkStorage('/', ...)` check (incompatible with Cloud Run `tmpfs` and Windows dev) while retaining `db.pingCheck` and `memory` checks. |
| **P1** | `backend/src/database/migrations/1733100000000-AddCareerStatusCreatedIndex.ts` | Update misleading comment regarding `CONCURRENTLY` / transaction wrapper to accurately reflect the migration behavior. |
| **P2** | `backend/.env.example` & `backend/docs/production-database-setup.md` | Remove `sm://` documentation in favor of native Cloud Run `--set-secrets`; document two-user (`intam_app` + `intam_migration`) permissions; document Private Services Access & Direct VPC Egress; correct `db-g1-small` `max_connections` (50) and Cloud Run concurrency (80) calculations. |

### 8. Implementation Priority
1. **P0 — Deployment & Startup Blockers:** Lockfile (`npm ci`), `data-source.ts` (`DB_PORT` & Unix socket guard), `database.module.ts` (production error logging), removal of broken `sm://` resolver, and `deploy.yml` (`typeorm/cli.js`, idempotent job deploy, env vars, WIF, post-deploy health check).
2. **P1 — CI Gate & Runtime Reliability:** PostgreSQL test execution in `ci.yml`, `HealthController` Cloud Run compatibility, and migration comment accuracy.
3. **P2 — Documentation & Least-Privilege Alignment:** Updating `backend/docs/production-database-setup.md` and `backend/.env.example` to match the verified implementation.
