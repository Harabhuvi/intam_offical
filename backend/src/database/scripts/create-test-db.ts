#!/usr/bin/env ts-node
/**
 * create-test-db.ts — Creates the test database if it does not exist.
 *
 * Usage: npm run db:create:test
 *
 * Connects to the default 'postgres' maintenance database using the same
 * credentials as the development DB (only the database name differs).
 * Reads the target DB name from the TEST_DB_NAME env var, or defaults to
 * the DB_NAME from .env with a '_test' suffix.
 *
 * Never drops the existing test database.
 */
import 'reflect-metadata';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { Client } from 'pg';

// Load base env first (credentials), then test env for name override only
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env.local'), override: false });

// Derive the test database name: TEST_DB_NAME env var, or base DB_NAME + '_test'
const baseDbName = process.env.DB_NAME ?? 'intam_db';
const TEST_DB    = process.env.TEST_DB_NAME ?? `${baseDbName}_test`;

async function createTestDb(): Promise<void> {
  // Connect to the maintenance DB (never the target DB) to issue CREATE DATABASE
  const client = new Client({
    host:     process.env.DB_HOST     ?? 'localhost',
    port:     Number.parseInt(process.env.DB_PORT ?? '5432', 10),
    database: 'postgres',
    user:     process.env.DB_USER     ?? 'postgres',
    password: process.env.DB_PASSWORD ?? '',
  });

  console.log(`[create-test-db] Connecting to postgres maintenance DB...`);
  await client.connect();

  // PostgreSQL does not support CREATE DATABASE IF NOT EXISTS directly —
  // use a DO block to check pg_database first.
  const exists = await client.query(
    `SELECT 1 FROM pg_database WHERE datname = $1`,
    [TEST_DB],
  );

  if (exists.rowCount === 0) {
    // Identifier cannot be parameterized — safe because TEST_DB comes from env, not user input
    await client.query(`CREATE DATABASE "${TEST_DB}"`);
    console.log(`[create-test-db] ✓ Created database "${TEST_DB}".`);
  } else {
    console.log(`[create-test-db] ✓ Database "${TEST_DB}" already exists — no changes made.`);
  }

  await client.end();
  console.log('[create-test-db] Done.');
}

createTestDb().catch((err) => {
  console.error('[create-test-db] Failed:', err.message);
  process.exit(1);
});
