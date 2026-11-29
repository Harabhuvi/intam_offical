#!/usr/bin/env ts-node
/**
 * seed-admin.ts — Seeds the first admin user into the database.
 *
 * Usage:
 *   npm run db:seed:admin
 *
 * Required env vars (reads from .env):
 *   ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_FIRST_NAME, ADMIN_LAST_NAME
 *
 * Safe to run multiple times — uses INSERT ... ON CONFLICT DO NOTHING.
 * Never drops or modifies existing data.
 */
import 'reflect-metadata';
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as bcrypt from 'bcryptjs';
import { AppDataSource } from '../data-source';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

async function seedAdmin(): Promise<void> {
  const email     = process.env.ADMIN_EMAIL     ?? 'admin@intamsolutions.com';
  const password  = process.env.ADMIN_PASSWORD  ?? '';
  const firstName = process.env.ADMIN_FIRST_NAME ?? 'Admin';
  const lastName  = process.env.ADMIN_LAST_NAME  ?? 'User';

  if (!password) {
    console.error('[seed-admin] ADMIN_PASSWORD env var is required. Aborting.');
    process.exit(1);
  }

  console.log('[seed-admin] Connecting to database...');
  await AppDataSource.initialize();

  const hashed = await bcrypt.hash(password, 12);

  const result = await AppDataSource.query(
    `INSERT INTO users ("firstName", "lastName", email, password, role, "isActive", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, $4, 'admin', true, NOW(), NOW())
     ON CONFLICT (email) DO NOTHING
     RETURNING id, email, role`,
    [firstName, lastName, email, hashed],
  );

  if (result.length === 0) {
    console.log(`[seed-admin] ✓ Admin user already exists for ${email} — no changes made.`);
  } else {
    console.log(`[seed-admin] ✓ Admin user created: ${email} (id: ${result[0].id})`);
  }

  await AppDataSource.destroy();
  console.log('[seed-admin] Done.');
}

seedAdmin().catch((err) => {
  console.error('[seed-admin] Failed:', err);
  process.exit(1);
});
