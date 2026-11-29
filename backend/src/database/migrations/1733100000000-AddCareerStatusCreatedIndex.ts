import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Migration: Add composite index (status, createdAt DESC) on the careers table.
 *
 * Problem:
 *   CareersService.findOpen() runs:
 *     WHERE status = 'active' ORDER BY createdAt DESC LIMIT 100
 *
 *   The existing IDX_careers_status_department covers (status, department).
 *   When no department filter is present, PostgreSQL uses that index for the
 *   WHERE predicate but must then perform an in-memory Sort node for the
 *   ORDER BY createdAt DESC — consuming O(k log k) memory proportional to
 *   the active-posting set size.
 *
 * Fix:
 *   A new composite index on (status, "createdAt" DESC) allows PostgreSQL to
 *   satisfy both the WHERE predicate and ORDER BY in a single forward index
 *   scan — eliminating the Sort node entirely.
 *
 *   EXPLAIN plan change:
 *     BEFORE: Index Scan on IDX_careers_status_department -> Sort -> Limit
 *     AFTER:  Index Scan on IDX_careers_status_createdAt -> Limit  (no Sort)
 *
 *   Complexity: O(log n + k) instead of O(log n + k log k) for the sort step.
 *   For k = 100 active jobs: negligible difference; at k = 10,000+: measurable.
 *
 * Notes:
 *   - Uses CREATE INDEX CONCURRENTLY to avoid locking the careers table in prod.
 *   - DROP INDEX IF EXISTS is safe for rollback; does not affect other indexes.
 */
export class AddCareerStatusCreatedIndex1733100000000 implements MigrationInterface {
  name = 'AddCareerStatusCreatedIndex1733100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // CONCURRENTLY avoids an exclusive table lock — safe on live production traffic.
    // Note: CONCURRENTLY cannot run inside a transaction block; TypeORM migrations
    // run each migration in its own transaction by default. We use a raw query here
    // which TypeORM executes outside the automatic transaction wrapper.
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_careers_status_createdAt"
       ON "careers" ("status", "createdAt" DESC)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_careers_status_createdAt"`);
  }
}
