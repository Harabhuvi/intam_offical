#!/usr/bin/env ts-node
/**
 * reset-admin-password.ts — Secure, idempotent admin password reset utility.
 *
 * Usage:
 *   npm run db:reset:admin
 *
 * Password resolution priority (reads from process.env / .env):
 *   1. ADMIN_NEW_PASSWORD
 *   2. ADMIN_PASSWORD
 *   3. ADMIN_DEFAULT_PASSWORD
 *
 * Security & guarantees:
 *   - Updates ONLY the password (and updatedAt) of the existing
 *     `admin@intamsolutions.com` admin account.
 *   - Preserves user ID, role, isActive, firstName, lastName, avatar, createdAt.
 *   - Uses BcryptPasswordHasher (bcryptjs) from the auth module.
 *   - Enforces password strength before connecting to PostgreSQL.
 *   - Uses parameterized SQL ($1, $2, $3) exclusively.
 *   - Idempotent: if the stored bcrypt hash already matches the target password,
 *     skips the UPDATE and exits 0.
 *   - Never logs the plaintext password or bcrypt hash.
 */
// Disable SQL parameter logging BEFORE loading data-source so TypeORM never
// prints the password hash in "query: ... -- PARAMETERS: [...]" output.
process.env.DB_LOGGING = 'false';

import 'reflect-metadata';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { AppDataSource } from '../data-source';
import { BcryptPasswordHasher } from '../../auth/security/bcrypt-password-hasher';

// Load .env from backend root (override: true so recent .env edits take effect),
// then re-enforce DB_LOGGING='false' for this script.
dotenv.config({ path: path.resolve(__dirname, '../../../.env'), override: true });
process.env.DB_LOGGING = 'false';
AppDataSource.setOptions({ logging: false });

const TARGET_ADMIN_EMAIL = 'admin@intamsolutions.com';
const BCRYPT_MAX_BYTES   = 72;

interface AdminUserRow {
  id: string;
  email: string;
  password: string;
  role: string;
  isActive: boolean;
}

/**
 * Validates password strength without ever echoing the password in error messages.
 */
function validatePasswordStrength(password: string): string[] {
  const issues: string[] = [];

  if (!password) {
    issues.push('Password environment variable (ADMIN_NEW_PASSWORD or ADMIN_PASSWORD) is empty or unset.');
    return issues;
  }
  if (password.trim() !== password) {
    issues.push('Password must not contain leading or trailing whitespace.');
  }
  if (password.length < 8) {
    issues.push('Password must be at least 8 characters long.');
  }
  if (Buffer.byteLength(password, 'utf8') > BCRYPT_MAX_BYTES) {
    issues.push(`Password must not exceed ${BCRYPT_MAX_BYTES} UTF-8 bytes (bcrypt limit).`);
  }
  if (!/[A-Z]/.test(password)) {
    issues.push('Password must contain at least one uppercase letter (A-Z).');
  }
  if (!/[a-z]/.test(password)) {
    issues.push('Password must contain at least one lowercase letter (a-z).');
  }
  if (!/[0-9]/.test(password)) {
    issues.push('Password must contain at least one digit (0-9).');
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    issues.push('Password must contain at least one special character (e.g. @, #, $, !, %).');
  }
  if (/^REPLACE_WITH_/i.test(password) || password.toLowerCase() === 'password') {
    issues.push('Password must not be a placeholder value.');
  }

  return issues;
}

async function resetAdminPassword(): Promise<void> {
  const newPassword =
    process.env.ADMIN_NEW_PASSWORD ??
    process.env.ADMIN_PASSWORD ??
    process.env.ADMIN_DEFAULT_PASSWORD ??
    '';

  const validationIssues = validatePasswordStrength(newPassword);
  if (validationIssues.length > 0) {
    console.error('[reset-admin-password] Password validation failed:');
    for (const issue of validationIssues) {
      console.error(`  - ${issue}`);
    }
    process.exit(1);
  }

  const hasher = new BcryptPasswordHasher();

  console.log('[reset-admin-password] Connecting to database...');
  await AppDataSource.initialize();

  try {
    const rows = await AppDataSource.query<AdminUserRow[]>(
      `SELECT id, email, password, role, "isActive"
         FROM users
        WHERE email = $1
          AND role = 'admin'
        LIMIT 1`,
      [TARGET_ADMIN_EMAIL],
    );

    if (rows.length === 0) {
      console.error(
        `[reset-admin-password] Admin account "${TARGET_ADMIN_EMAIL}" (role='admin') not found. ` +
        `Run "npm run db:seed:admin" first.`,
      );
      process.exitCode = 1;
      return;
    }

    const admin = rows[0];

    // Idempotency check: compare against current bcrypt hash
    const alreadyMatches = await hasher.compare(newPassword, admin.password);
    if (alreadyMatches) {
      console.log(
        `[reset-admin-password] ✓ Password for ${admin.email} (id: ${admin.id}, role: ${admin.role}, isActive: ${admin.isActive}) is already up to date — no changes made.`,
      );
      return;
    }

    const hashedPassword = await hasher.hash(newPassword);

    // Note: For UPDATE ... RETURNING in TypeORM's pg driver, query() returns
    // [rows, rowCount] tuple.
    const rawResult = await AppDataSource.query(
      `UPDATE users
          SET password = $1,
              "updatedAt" = NOW()
        WHERE id = $2
          AND email = $3
          AND role = 'admin'
       RETURNING id, email, role, "isActive", "updatedAt"`,
      [hashedPassword, admin.id, TARGET_ADMIN_EMAIL],
    );

    const updatedRows: Array<{ id: string; email: string; role: string; isActive: boolean; updatedAt: Date }> =
      Array.isArray(rawResult?.[0]) ? rawResult[0] : rawResult;

    if (!updatedRows || updatedRows.length === 0) {
      console.error('[reset-admin-password] Update affected 0 rows. Aborting.');
      process.exitCode = 1;
      return;
    }

    const row = updatedRows[0];
    console.log(
      `[reset-admin-password] ✓ Password updated for ${row.email} (id: ${row.id}, role: ${row.role}, isActive: ${row.isActive}).`,
    );
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
    console.log('[reset-admin-password] Database connection closed.');
  }
}

resetAdminPassword().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : 'Unknown error';
  console.error('[reset-admin-password] Failed:', message);
  process.exit(1);
});
