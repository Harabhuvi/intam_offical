# INTAM SOLUTIONS — Production Database Setup Guide

> **Stack:** PostgreSQL (Cloud SQL) + TypeORM + NestJS + Google Cloud Run
> **Branch:** `chore/codebase-cleanup`

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Google Cloud SQL Setup](#2-google-cloud-sql-setup)
3. [Google Secret Manager](#3-google-secret-manager)
4. [Environment Variables Reference](#4-environment-variables-reference)
5. [Connection Pooling](#5-connection-pooling)
6. [Schema Synchronization Policy](#6-schema-synchronization-policy)
7. [Running Migrations](#7-running-migrations)
8. [Health Checks](#8-health-checks)
9. [Database Timeouts](#9-database-timeouts)
10. [Security Checklist](#10-security-checklist)
11. [CI/CD Pipeline](#11-cicd-pipeline)
12. [Production Risks Register](#12-production-risks-register)
13. [Disaster Recovery](#13-disaster-recovery)

---

## 1. Architecture Overview

```
                        ┌──────────────────────────────────────────┐
                        │           Google Cloud Run               │
                        │                                          │
  Internet ──► HTTPS ──►│  intam-backend (NestJS container)        │
                        │  PORT 4000 · non-root user nestjs:1001   │
                        │                                          │
                        │  Secrets injected at startup via         │
                        │  Secret Manager (sm:// resolution)       │
                        └─────────────────┬────────────────────────┘
                                          │  Unix Socket (IAM auth)
                                          │  /cloudsql/PROJECT:REGION:INSTANCE
                                          ▼
                        ┌──────────────────────────────────────────┐
                        │       Cloud SQL for PostgreSQL 16        │
                        │                                          │
                        │  Private IP · No public IP               │
                        │  Automated backups · PITR enabled        │
                        │  SSL enforced on TCP connections         │
                        └──────────────────────────────────────────┘
```

**Key security properties:**
- PostgreSQL port **5432 is never exposed publicly** — Cloud Run connects via Unix socket.
- No `.env` files exist on the container image — secrets arrive via Secret Manager at runtime.
- Container runs as non-root user (`nestjs`, UID 1001).
- `DB_SYNC=false` is enforced at the application level even if misconfigured.

---

## 2. Google Cloud SQL Setup

### 2.1 Create the Cloud SQL instance

```bash
gcloud sql instances create intam-prod \
  --database-version=POSTGRES_16 \
  --region=asia-south1 \
  --tier=db-g1-small \
  --no-assign-ip \
  --network=default \
  --deletion-protection \
  --backup-start-time=02:00 \
  --enable-point-in-time-recovery \
  --maintenance-window-day=SUN \
  --maintenance-window-hour=3
```

### 2.2 Create the production database and user

```bash
# Create the database
gcloud sql databases create intam_db --instance=intam-prod

# Create a least-privilege application user (not the postgres superuser)
gcloud sql users create intam_app \
  --instance=intam-prod \
  --password=$(openssl rand -base64 32)

# Grant minimum necessary permissions
gcloud sql connect intam-prod --user=postgres --database=intam_db
```

Inside psql:
```sql
-- Grant only what the application needs
GRANT CONNECT ON DATABASE intam_db TO intam_app;
GRANT USAGE  ON SCHEMA public TO intam_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO intam_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO intam_app;
-- Allow future tables/sequences created by migrations
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO intam_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO intam_app;
-- Migration runner needs CREATE TABLE and CREATE INDEX
GRANT CREATE ON SCHEMA public TO intam_app;
```

### 2.3 Add Cloud SQL Auth Proxy to Cloud Run

Cloud Run connects to Cloud SQL via the **Cloud SQL Auth Proxy Unix socket** — no network firewall rules needed.

The deploy workflow's `--add-cloudsql-instances` flag wires this up automatically:
```
--add-cloudsql-instances=PROJECT:REGION:intam-prod
```

The Cloud Run service account must have:
```bash
gcloud projects add-iam-policy-binding PROJECT_ID \
  --member="serviceAccount:cloudrun-sa@PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/cloudsql.client"
```

Set `DB_HOST` to the socket path:
```
DB_HOST=/cloudsql/PROJECT_ID:asia-south1:intam-prod
```

---

## 3. Google Secret Manager

### 3.1 Create secrets

```bash
PROJECT=intam-prod-project  # replace with your GCP project ID

# Database credentials
echo -n "/cloudsql/PROJECT:asia-south1:intam-prod" | \
  gcloud secrets create db-host --data-file=- --project=$PROJECT

echo -n "intam_app" | \
  gcloud secrets create db-user --data-file=- --project=$PROJECT

openssl rand -base64 32 | \
  gcloud secrets create db-password --data-file=- --project=$PROJECT

echo -n "intam_db" | \
  gcloud secrets create db-name --data-file=- --project=$PROJECT

# JWT secrets (minimum 32 characters each, different values)
openssl rand -base64 48 | \
  gcloud secrets create jwt-secret --data-file=- --project=$PROJECT

openssl rand -base64 48 | \
  gcloud secrets create jwt-refresh-secret --data-file=- --project=$PROJECT

# SMTP password
echo -n "your-smtp-app-password" | \
  gcloud secrets create smtp-password --data-file=- --project=$PROJECT
```

### 3.2 Grant access to the Cloud Run service account

```bash
SA="cloudrun-sa@PROJECT_ID.iam.gserviceaccount.com"
for SECRET in db-host db-user db-password db-name jwt-secret jwt-refresh-secret smtp-password; do
  gcloud secrets add-iam-policy-binding $SECRET \
    --member="serviceAccount:$SA" \
    --role="roles/secretmanager.secretAccessor" \
    --project=$PROJECT
done
```

### 3.3 How the sm:// resolver works

The application's `src/config/secrets.ts` module resolves `sm://` prefixed environment variables **at startup**, before NestJS boots:

```
# Cloud Run environment variable (not in .env)
DB_PASSWORD=sm://intam-prod-project/db-password

# At runtime, main.ts calls resolveSecrets() which replaces:
# process.env.DB_PASSWORD = "<actual password from Secret Manager>"
```

The resolver is a no-op in development (`NODE_ENV !== 'production'`).

> [!IMPORTANT]
> Never set literal secret values in Cloud Run environment variables. Always use Secret Manager references. Secret Manager audit logs track every access.

---

## 4. Environment Variables Reference

### 4.1 Cloud Run environment variables (non-sensitive)

Set these directly as Cloud Run environment variables:

| Variable | Production Value | Notes |
|----------|-----------------|-------|
| `NODE_ENV` | `production` | Disables Swagger, enforces sync:false |
| `PORT` | `4000` | Cloud Run routes to this port |
| `API_PREFIX` | `api/v1` | URL prefix |
| `DB_PORT` | `5432` | Standard PostgreSQL port |
| `DB_SYNC` | `false` | Never true in production |
| `DB_LOGGING` | `false` | No SQL logging in production |
| `DB_POOL_MAX` | `5` | Conservative for Cloud Run (1 req/instance default) |
| `DB_POOL_MIN` | `1` | Keep one warm connection |
| `DB_STATEMENT_TIMEOUT` | `30000` | Kill queries running > 30 s |
| `DB_IDLE_TIMEOUT` | `30000` | Release idle connections after 30 s |
| `DB_CONN_TIMEOUT` | `5000` | Fail fast if pool exhausted |
| `JWT_EXPIRES_IN` | `15m` | Short-lived access tokens |
| `JWT_REFRESH_EXPIRES_IN` | `7d` | Refresh token lifetime |
| `ALLOWED_ORIGINS` | `https://intamsolutions.com` | CORS allowlist |

### 4.2 Cloud Run secret references (sensitive)

Set these as Secret Manager mounts or `sm://` env var values:

| Variable | Secret Name | Notes |
|----------|-------------|-------|
| `DB_HOST` | `db-host` | Socket path or Cloud SQL IP |
| `DB_USER` | `db-user` | Application DB user (not postgres) |
| `DB_PASSWORD` | `db-password` | Application DB password |
| `DB_NAME` | `db-name` | Database name |
| `JWT_SECRET` | `jwt-secret` | Min 32 chars, unique |
| `JWT_REFRESH_SECRET` | `jwt-refresh-secret` | Min 32 chars, different from JWT_SECRET |
| `MAIL_PASSWORD` | `smtp-password` | SMTP app password |

### 4.3 Variables that must NEVER be committed

`.gitignore` already covers `.env` and `.env.local`. Additionally:
- Never commit `*.pem`, `*.key`, `service-account.json`, `credentials.json`
- Use `git secret` or `gitleaks` pre-commit hook to prevent accidental commits

---

## 5. Connection Pooling

TypeORM uses `pg` (node-postgres) under the hood. Pool configuration is in `src/database/data-source.ts`.

### 5.1 Cloud Run pooling strategy

Cloud Run instances scale horizontally. Each instance holds its own connection pool.

```
Total DB connections = DB_POOL_MAX × number_of_running_instances
```

Cloud SQL `db-g1-small` supports ~100 concurrent connections.

```
Example: DB_POOL_MAX=5, max Cloud Run instances=10
→ Max connections = 50 (well within Cloud SQL limit)
```

> [!WARNING]
> If you increase `--max-instances` on Cloud Run, **reduce `DB_POOL_MAX`** proportionally to avoid exceeding Cloud SQL's `max_connections`. Alternatively, use [Cloud SQL Proxy with connection multiplexing](https://cloud.google.com/sql/docs/postgres/sql-proxy).

### 5.2 Pool parameters

| Parameter | Dev Default | Prod Recommended | Notes |
|-----------|------------|-----------------|-------|
| `DB_POOL_MAX` | 20 | 5 | Per Cloud Run instance |
| `DB_POOL_MIN` | 1 | 1 | Keeps one warm connection |
| `DB_IDLE_TIMEOUT` | 30000ms | 30000ms | Release unused connections |
| `DB_CONN_TIMEOUT` | 5000ms | 5000ms | Fail fast on pool exhaustion |
| `DB_STATEMENT_TIMEOUT` | — | 30000ms | Terminate long-running queries |

---

## 6. Schema Synchronization Policy

> [!CAUTION]
> `DB_SYNC=true` or `synchronize: true` in production will silently DROP and re-CREATE columns, losing data. It is doubly-guarded in this codebase.

**Guard 1 — `data-source.ts`:**
```typescript
synchronize: process.env.DB_SYNC === 'true' && !isProduction,
```

**Guard 2 — `database.module.ts` (TypeORM runtime):**
```typescript
synchronize: config.get('app.database.sync') && nodeEnv !== 'production',
```

Both guards must pass. Setting `DB_SYNC=true` in production has no effect.

---

## 7. Running Migrations

### 7.1 Development

```bash
cd backend

# See migration status
npm run migration:show

# Apply pending migrations to dev DB
npm run migration:run

# Apply to test DB only (safe)
npm run migration:run:test

# Generate a new migration from entity diff
npm run migration:generate -- src/database/migrations/YourMigrationName

# Create a blank migration file
npm run migration:create -- src/database/migrations/YourMigrationName

# Roll back the last migration (dev/test only)
npm run migration:revert
```

### 7.2 Production migration process

**Production migrations run via the CI/CD pipeline — never manually.**

The deploy workflow (`deploy.yml`) runs migrations in a Cloud Run Job **before** swapping traffic to the new container:

```
1. Build new Docker image
2. Push to Artifact Registry
3. Create a Cloud Run Job with the new image
4. Execute: typeorm migration:run -d dist/database/data-source.js
5. Wait for job success
6. Deploy the new Cloud Run service revision (traffic swap)
```

This guarantees the schema is always up-to-date before the new code handles requests.

> [!IMPORTANT]
> **Write safe, additive migrations.** Never drop columns in the same migration that removes application code — use the expand-contract pattern:
> 1. Migration A: Add new column (nullable, with default)
> 2. Deploy application code that writes both old and new columns
> 3. Migration B: Drop old column (separate deployment cycle)

### 7.3 Emergency rollback

```bash
# Roll back one migration (run from a Cloud Run Job, same pattern as migration:run)
npm run migration:revert
```

> [!WARNING]
> `migration:revert` only reverts the last migration. For multi-step rollbacks, run it repeatedly. Ensure each migration's `down()` method is correct before merging.

---

## 8. Health Checks

Three endpoints are available. All are `@Public()` — no JWT required.

| Endpoint | Purpose | Use as |
|----------|---------|--------|
| `GET /api/v1/health/live` | Liveness — process alive, memory OK | Cloud Run liveness probe |
| `GET /api/v1/health/ready` | Readiness — DB reachable | Cloud Run startup/readiness probe |
| `GET /api/v1/health` | Full check — DB + memory + disk | Dashboards, monitoring |

### Cloud Run probe configuration (via `gcloud`)

```bash
gcloud run services update intam-backend \
  --region=asia-south1 \
  --liveness-probe-http-get-path=/api/v1/health/live \
  --liveness-probe-initial-delay-seconds=10 \
  --liveness-probe-period-seconds=30 \
  --liveness-probe-failure-threshold=3 \
  --startup-probe-http-get-path=/api/v1/health/ready \
  --startup-probe-initial-delay-seconds=5 \
  --startup-probe-period-seconds=5 \
  --startup-probe-failure-threshold=12
```

### Success response

```json
{
  "status": "ok",
  "info": {
    "database": { "status": "up" },
    "memory_heap": { "status": "up" }
  },
  "error": {},
  "details": { ... }
}
```

### Failure response (503)

```json
{
  "status": "error",
  "info": {},
  "error": {
    "database": { "status": "down", "message": "connect ECONNREFUSED" }
  }
}
```

---

## 9. Database Timeouts

### 9.1 Statement timeout

`DB_STATEMENT_TIMEOUT=30000` sets a 30-second PostgreSQL statement timeout via the `options` pool parameter:
```
-c statement_timeout=30000
```

If a query exceeds 30 s, PostgreSQL cancels it with SQLSTATE `57014`. The `GlobalExceptionFilter` maps this to HTTP 504 Gateway Timeout:

```json
{
  "success": false,
  "statusCode": 504,
  "error": "Gateway Timeout",
  "message": "Database query timed out"
}
```

### 9.2 Connection timeout

`DB_CONN_TIMEOUT=5000` (5 s) — the pool waits up to 5 s for a free connection before throwing. Mapped by `GlobalExceptionFilter` to HTTP 503.

### 9.3 Idle connection timeout

`DB_IDLE_TIMEOUT=30000` (30 s) — connections idle for more than 30 s are released back to the OS. Prevents connection leaks when Cloud Run scales down.

---

## 10. Security Checklist

| Item | Status | Notes |
|------|--------|-------|
| `.env` in `.gitignore` | ✅ | Root `.gitignore` covers all `.env*` variants |
| `.env` not in Docker image | ✅ | Dockerfile copies only `dist/` and `node_modules/` |
| Credentials via Secret Manager | ✅ | `sm://` resolver in `src/config/secrets.ts` |
| `DB_SYNC=false` in production | ✅ | Double-guarded in `data-source.ts` and `database.module.ts` |
| SQL logging disabled in production | ✅ | `logging: ['error', 'warn']` when `NODE_ENV=production` |
| Parameterized queries | ✅ | TypeORM QueryBuilder always uses `$1` placeholders |
| No raw string interpolation in SQL | ✅ | Admin dashboard uses `metadata.tableName` (safe, no user input) |
| DTO validation with whitelist | ✅ | `ValidationPipe(whitelist, forbidNonWhitelisted)` |
| PG error codes sanitized | ✅ | `GlobalExceptionFilter` — no SQL details in responses |
| PostgreSQL port not public | ✅ | Cloud SQL private IP + Unix socket only |
| Container runs as non-root | ✅ | `USER nestjs` (UID 1001) in Dockerfile |
| JWT minimum length enforced | ✅ | Startup guard rejects < 32 char secrets in production |
| JWT_SECRET ≠ JWT_REFRESH_SECRET | ✅ | Startup guard enforces uniqueness |
| Health endpoints require no auth | ✅ | `@Public()` decorator |
| Swagger disabled in production | ✅ | Only mounted when `NODE_ENV !== 'production'` |
| Security headers | ✅ | `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` |
| Rate limiting | ✅ | `ThrottlerModule` — 100 req/min default |
| CORS origin allowlist | ✅ | `ALLOWED_ORIGINS` env var |
| Statement timeout | ✅ | `DB_STATEMENT_TIMEOUT=30000` |
| Application DB user (least privilege) | ⚠️ | Use `intam_app` not `postgres` superuser |

---

## 11. CI/CD Pipeline

The pipeline enforces this order:

```
Push to main
    │
    ▼
[1] test job ─── Runs Jest (23 suites, 197 tests) against CI PostgreSQL
    │             Applies migrations to CI DB first
    │
    ▼ (only if tests pass)
[2] build job ── docker build + push to Artifact Registry
    │
    ▼ (only if image pushed)
[3] migrate job ─ Cloud Run Job: typeorm migration:run (production DB)
    │              Must succeed before traffic swap
    │
    ▼ (only if migrations succeed)
[4] deploy job ── Cloud Run traffic swap to new revision
```

### Required GitHub Secrets

| Secret | Description |
|--------|-------------|
| `GCP_PROJECT_ID` | Google Cloud project ID |
| `GCP_SA_KEY` | Service account JSON key for GitHub Actions |
| `GCP_CLOUDRUN_SA` | Cloud Run runtime service account email |
| `CLOUD_SQL_CONNECTION_NAME` | `PROJECT:REGION:INSTANCE` |

> [!NOTE]
> Never put actual credential values in `deploy.yml`. Use GitHub Encrypted Secrets (Settings → Secrets → Actions).

---

## 12. Production Risks Register

| Risk | Severity | Mitigation |
|------|---------|-----------|
| **R1: `DB_SYNC=true` in production** | Critical | Double-guarded in DataSource + DatabaseModule; requires both a code change AND an env override |
| **R2: Secret leaks in logs** | High | Filter never logs `exception.message` for SQL errors; password fields have `select: false` |
| **R3: Pool exhaustion under load** | High | `DB_POOL_MAX=5`, `DB_CONN_TIMEOUT=5000`, 503 on exhaustion; Cloud Run autoscaling adds instances |
| **R4: Long-running queries blocking pool** | High | `DB_STATEMENT_TIMEOUT=30000` terminates at 30 s; 504 returned to client |
| **R5: Migration failure mid-deploy** | High | Migrate job must succeed before `deploy` job runs; failed migration fails the pipeline |
| **R6: Postgres superuser in production** | Medium | Use `intam_app` with least-privilege grants (Section 2.2) |
| **R7: ILIKE O(n) full scans at scale** | Low | Documented in `docs/database-performance.md`; add `pg_trgm` GIN when >10k rows |
| **R8: Offset pagination at high page numbers** | Low | O(n) for large offsets; migrate to keyset pagination when >50k rows |
| **R9: `@google-cloud/secret-manager` missing** | Medium | Package is optional (lazy require); add to `dependencies` when Secret Manager is activated |

---

## 13. Disaster Recovery

### 13.1 Point-in-time recovery (PITR)

Cloud SQL PITR is enabled on the instance. Restore to a specific timestamp:

```bash
gcloud sql instances clone intam-prod intam-prod-restore \
  --point-in-time="2026-11-29T10:00:00.000Z"
```

### 13.2 Automated backups

Daily backups at 02:00 UTC are configured on the Cloud SQL instance. Retention: 7 days.

### 13.3 Manual backup before risky migrations

```bash
gcloud sql backups create --instance=intam-prod --description="pre-migration-$(date +%Y%m%d)"
```

### 13.4 Rollback runbook

```
1. Identify failing migration (check Cloud Run Job logs in Cloud Console)
2. Run migration:revert via a Cloud Run Job (same pattern as migration:run in deploy.yml)
3. Re-deploy the previous Docker image revision:
   gcloud run services update-traffic intam-backend \
     --to-revisions=PREVIOUS_REVISION=100 \
     --region=asia-south1
4. Verify /api/v1/health/ready returns 200
5. File a post-mortem and fix the migration's down() method
```

---

## Appendix: Local Development Setup

```bash
# 1. Copy and fill in .env
cp .env.example .env
# Edit .env with your local PostgreSQL credentials

# 2. Create the test DB
npm run db:create:test

# 3. Apply migrations
npm run migration:run       # dev DB
npm run migration:run:test  # test DB

# 4. Seed admin user
npm run db:seed:admin

# 5. Start the dev server
npm run start:dev

# 6. Run tests
npm test

# 7. Verify query plans (requires DB to have data)
npm run db:explain
npm run db:explain:new
```
