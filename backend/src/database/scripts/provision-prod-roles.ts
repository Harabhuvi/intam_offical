/**
 * provision-prod-roles.ts — One-time idempotent Cloud SQL least-privilege setup.
 *
 * Executed as the Cloud SQL `postgres` user over the Cloud SQL Auth Proxy Unix socket
 * BEFORE running TypeORM migrations as `intam_migration`.
 *
 * Actions (idempotent, non-destructive):
 *  1. Enables `uuid-ossp` extension in `intam_db`.
 *  2. Revokes `CREATE ON SCHEMA public` from `PUBLIC` and `intam_app`.
 *  3. Grants `USAGE, CREATE ON SCHEMA public` exclusively to `intam_migration`.
 *  4. Grants `CONNECT` and `USAGE ON SCHEMA public` to `intam_app`.
 *  5. Configures `ALTER DEFAULT PRIVILEGES FOR ROLE intam_migration IN SCHEMA public`
 *     so all tables/sequences created by `intam_migration` automatically grant
 *     DML-only (`SELECT, INSERT, UPDATE, DELETE` / `USAGE, SELECT`) to `intam_app`.
 *
 * Never logs credentials or passwords.
 */
import { Client } from 'pg';

async function provisionRoles(): Promise<void> {
  const host = process.env.DB_HOST;
  const port = Number.parseInt(process.env.DB_PORT ?? '5432', 10);
  const database = process.env.DB_NAME ?? 'intam_db';
  const user = process.env.DB_USER ?? 'postgres';
  const password = process.env.DB_PASSWORD;

  if (!host || !password) {
    console.error('[provision-prod-roles] Missing DB_HOST or DB_PASSWORD.');
    process.exit(1);
  }

  const isUnixSocket = host.startsWith('/');
  const client = new Client({
    host,
    port,
    database,
    user,
    password,
    ssl: !isUnixSocket && process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  });

  await client.connect();
  console.log(`[provision-prod-roles] Connected to database "${database}" as "${user}".`);

  try {
    await client.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`);
    await client.query(`REVOKE CREATE ON SCHEMA public FROM PUBLIC;`);
    await client.query(`GRANT USAGE, CREATE ON SCHEMA public TO intam_migration;`);
    await client.query(`GRANT CONNECT ON DATABASE "${database}" TO intam_app;`);
    await client.query(`GRANT USAGE ON SCHEMA public TO intam_app;`);
    await client.query(`REVOKE CREATE ON SCHEMA public FROM intam_app;`);
    await client.query(`GRANT intam_migration TO postgres;`);

    await client.query(`
      ALTER DEFAULT PRIVILEGES FOR ROLE intam_migration IN SCHEMA public
      GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO intam_app;
    `);
    await client.query(`
      ALTER DEFAULT PRIVILEGES FOR ROLE intam_migration IN SCHEMA public
      GRANT USAGE, SELECT ON SEQUENCES TO intam_app;
    `);

    // Also ensure any existing tables/sequences in public grant DML to intam_app
    await client.query(`
      GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO intam_app;
    `);
    await client.query(`
      GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO intam_app;
    `);

    console.log('[provision-prod-roles] Least-privilege schema grants applied successfully.');
  } finally {
    await client.end();
  }
}

provisionRoles().catch((err) => {
  console.error('[provision-prod-roles] Failed:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
