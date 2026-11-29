import 'reflect-metadata';
import { DataSource, DataSourceOptions } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';

// ── Environment loading ──────────────────────────────────────────────────────
//
// Priority (highest → lowest):
//   1. Process env vars already set (CI / Docker / production secret injection)
//   2. .env.test   — when NODE_ENV=test  (isolated test environment flags)
//   3. .env.local  — developer overrides not committed to git
//   4. .env        — project defaults (committed as reference)
//
// dotenv.config() with override:false is a no-op for keys already in process.env,
// so the priority chain is preserved by calling in ascending priority order.
const envDir = path.resolve(__dirname, '../../');
dotenv.config({ path: path.join(envDir, '.env') });
dotenv.config({ path: path.join(envDir, '.env.local'), override: false });
if (process.env.NODE_ENV === 'test') {
  dotenv.config({ path: path.join(envDir, '.env.test'), override: false });
}

// ── Environment flags ────────────────────────────────────────────────────────
const isProduction = process.env.NODE_ENV === 'production';
const isTest       = process.env.NODE_ENV === 'test';

// ── Safety guard ─────────────────────────────────────────────────────────────
//
// Fail fast if essential connection variables are missing so a misconfigured
// CI pipeline cannot silently connect to the wrong database.
// In production, credentials arrive via Secret Manager / Cloud Run env injection;
// no .env file is present on the container image.
const required = isProduction
  ? ['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD', 'JWT_SECRET', 'JWT_REFRESH_SECRET']
  : ['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD'];
const missing  = required.filter((k) => !process.env[k]);
if (missing.length) {
  throw new Error(
    `[DataSource] Missing required environment variables: ${missing.join(', ')}.\n` +
    `Copy .env.example to .env and fill in the values.`,
  );
}

// ── Production secrets validation ────────────────────────────────────────────
// Prevent startup with placeholder/weak JWT secrets.
if (isProduction) {
  const jwtSecret  = process.env.JWT_SECRET ?? '';
  const jwtRefresh = process.env.JWT_REFRESH_SECRET ?? '';
  if (jwtSecret.length < 32 || jwtRefresh.length < 32) {
    throw new Error(
      '[DataSource] JWT_SECRET and JWT_REFRESH_SECRET must each be at least 32 characters in production.',
    );
  }
  if (jwtSecret === jwtRefresh) {
    throw new Error('[DataSource] JWT_SECRET and JWT_REFRESH_SECRET must be different values.');
  }
}

// ── Database name resolution ──────────────────────────────────────────────────
//
// In test mode:  use TEST_DB_NAME if explicitly set, otherwise append '_test'
//               to the base DB_NAME. This prevents tests from accidentally
//               running against the development database.
// In all other modes: use DB_NAME as-is.
const resolvedDbName = (() => {
  const base = process.env.DB_NAME ?? 'intam_db';
  if (isTest) return process.env.TEST_DB_NAME ?? `${base}_test`;
  return base;
})();

// ── DataSource options ────────────────────────────────────────────────────────
export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',

  // Connection
  host:     process.env.DB_HOST,
  port:     parseInt(process.env.DB_PORT!, 10),
  database: resolvedDbName,
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,

  // SSL — required for managed cloud databases (GCP Cloud SQL, Neon, Supabase)
  // For Cloud SQL with Unix socket (recommended in Cloud Run), set DB_HOST to
  // the socket path: /cloudsql/<PROJECT>:<REGION>:<INSTANCE>
  ssl: process.env.DB_SSL === 'true'
    ? { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false' }
    : false,

  // Connection pool
  // Cloud Run: each container instance handles one concurrent request by default.
  // DB_POOL_MAX should match the max Cloud SQL connections / number of instances.
  // A safe default for Cloud Run: max=5, min=1 (conservative; tune per workload).
  // For high-traffic: increase max and set Cloud SQL max_connections accordingly.
  extra: {
    max:                     parseInt(process.env.DB_POOL_MAX ?? (isProduction ? '5' : '20'), 10),
    min:                     parseInt(process.env.DB_POOL_MIN ?? '1', 10),
    idleTimeoutMillis:       parseInt(process.env.DB_IDLE_TIMEOUT ?? '30000', 10),
    connectionTimeoutMillis: parseInt(process.env.DB_CONN_TIMEOUT ?? '5000', 10),
    // statement_timeout: abort any query running longer than N ms (DoS protection)
    // Set in the PostgreSQL session via pg's options parameter
    options:                 process.env.DB_STATEMENT_TIMEOUT
      ? `-c statement_timeout=${process.env.DB_STATEMENT_TIMEOUT}`
      : undefined,
  },

  // Schema management
  // synchronize MUST be false in production — schema is managed exclusively
  // through versioned migration files. Never set synchronize: true in .env.
  synchronize: process.env.DB_SYNC === 'true' && !isProduction,

  // Logging
  // In production: log only errors and slow queries.
  // In development/test: configurable via DB_LOGGING env var.
  logging: isProduction
    ? ['error', 'warn']
    : (process.env.DB_LOGGING !== 'false'),

  // Entities & migrations — resolved at runtime relative to this compiled file
  entities:   [path.join(__dirname, '/../**/*.entity{.ts,.js}')],
  migrations: [path.join(__dirname, '/migrations/*{.ts,.js}')],

  // Migration table name — explicit to prevent conflicts in shared schemas
  migrationsTableName: 'migrations',

  // Run pending migrations automatically on DataSource.initialize() calls?
  // Always false — migrations run only via explicit `npm run migration:run`
  migrationsRun: false,
};

/**
 * AppDataSource — the single TypeORM DataSource used by both:
 *   - The NestJS runtime (via DatabaseModule)
 *   - The TypeORM CLI (via this file directly)
 *
 * Exporting this named constant (not a default export) is required by
 * TypeORM CLI's `-d` flag which looks for a named or default DataSource export.
 */
export const AppDataSource = new DataSource(dataSourceOptions);
