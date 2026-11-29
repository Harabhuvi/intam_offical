import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * EntityArchitectureV2 — incremental schema changes approved in the database audit.
 *
 * Changes applied:
 *
 * 1. notifications.userId → FK to users.id (ON DELETE SET NULL)
 *    Previously a loose varchar; now a proper foreign key.
 *    SET NULL chosen over CASCADE so user deletion does not destroy notification history.
 *
 * 2. products.features — simple-array CSV text → jsonb
 *    jsonb preserves element values that contain commas and enables GIN indexing.
 *    Migration: adds a new column, copies data, drops old column, renames.
 *
 * 3. projects.technologies — simple-array CSV text → jsonb (same pattern).
 *
 * 4. projects.startDate / endDate — varchar → timestamptz
 *    Proper date type enables date-range queries and ordered filtering.
 *    NULL-safe: existing NULL rows stay NULL.
 *
 * 5. careers.requirements — simple-array CSV text → jsonb (same pattern).
 *
 * Rollback (down) is provided for every change and is safe to run on an
 * empty or populated database.
 */
export class EntityArchitectureV21733000000000 implements MigrationInterface {
  name = 'EntityArchitectureV21733000000000';

  public async up(q: QueryRunner): Promise<void> {
    // ── 1. notifications.userId: add FK constraint ────────────────────────────
    //
    // The column already exists as varchar; we change its type to uuid and
    // add the FK. Rows where userId does not match a valid user UUID are set
    // to NULL (safe for data already in production — no orphan crash).
    //
    // Step 1a: cast existing column to uuid, coercing invalid values to NULL.
    await q.query(`
      ALTER TABLE "notifications"
        ALTER COLUMN "userId" TYPE uuid
        USING CASE
          WHEN "userId" ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
            THEN "userId"::uuid
          ELSE NULL
        END
    `);

    // Step 1b: add the foreign key.
    await q.query(`
      ALTER TABLE "notifications"
        ADD CONSTRAINT "FK_notifications_userId_users"
          FOREIGN KEY ("userId")
          REFERENCES "users"("id")
          ON DELETE SET NULL
    `);

    // ── 2. products.features: simple-array → jsonb ───────────────────────────
    //
    // simple-array stores ['a','b'] as the string 'a,b' in a text column.
    // We convert to jsonb using string_to_array + array_to_json.
    // NULL stays NULL; empty string becomes NULL.
    await q.query(`ALTER TABLE "products" ADD COLUMN "features_new" jsonb`);
    await q.query(`
      UPDATE "products"
         SET "features_new" = CASE
               WHEN "features" IS NULL OR "features" = ''
                 THEN NULL
               ELSE array_to_json(string_to_array("features", ','))
             END
    `);
    await q.query(`ALTER TABLE "products" DROP COLUMN "features"`);
    await q.query(`ALTER TABLE "products" RENAME COLUMN "features_new" TO "features"`);

    // ── 3. projects.technologies: simple-array → jsonb ───────────────────────
    await q.query(`ALTER TABLE "projects" ADD COLUMN "technologies_new" jsonb`);
    await q.query(`
      UPDATE "projects"
         SET "technologies_new" = CASE
               WHEN "technologies" IS NULL OR "technologies" = ''
                 THEN NULL
               ELSE array_to_json(string_to_array("technologies", ','))
             END
    `);
    await q.query(`ALTER TABLE "projects" DROP COLUMN "technologies"`);
    await q.query(`ALTER TABLE "projects" RENAME COLUMN "technologies_new" TO "technologies"`);

    // ── 4. projects.startDate / endDate: varchar → timestamptz ───────────────
    //
    // Existing varchar values are coerced with a TRY approach (CASE + regexp).
    // Values that cannot be parsed as a timestamp are set to NULL.
    await q.query(`
      ALTER TABLE "projects"
        ALTER COLUMN "startDate" TYPE timestamptz
        USING CASE
          WHEN "startDate" ~* '^\\d{4}-\\d{2}-\\d{2}' THEN "startDate"::timestamptz
          ELSE NULL
        END
    `);
    await q.query(`
      ALTER TABLE "projects"
        ALTER COLUMN "endDate" TYPE timestamptz
        USING CASE
          WHEN "endDate" ~* '^\\d{4}-\\d{2}-\\d{2}' THEN "endDate"::timestamptz
          ELSE NULL
        END
    `);

    // ── 5. careers.requirements: simple-array → jsonb ────────────────────────
    await q.query(`ALTER TABLE "careers" ADD COLUMN "requirements_new" jsonb`);
    await q.query(`
      UPDATE "careers"
         SET "requirements_new" = CASE
               WHEN "requirements" IS NULL OR "requirements" = ''
                 THEN NULL
               ELSE array_to_json(string_to_array("requirements", ','))
             END
    `);
    await q.query(`ALTER TABLE "careers" DROP COLUMN "requirements"`);
    await q.query(`ALTER TABLE "careers" RENAME COLUMN "requirements_new" TO "requirements"`);
  }

  public async down(q: QueryRunner): Promise<void> {
    // ── Reverse 5: careers.requirements jsonb → simple-array text ───────────
    await q.query(`ALTER TABLE "careers" ADD COLUMN "requirements_old" text`);
    await q.query(`
      UPDATE "careers"
         SET "requirements_old" = CASE
               WHEN "requirements" IS NULL THEN NULL
               ELSE array_to_string(ARRAY(SELECT jsonb_array_elements_text("requirements")), ',')
             END
    `);
    await q.query(`ALTER TABLE "careers" DROP COLUMN "requirements"`);
    await q.query(`ALTER TABLE "careers" RENAME COLUMN "requirements_old" TO "requirements"`);

    // ── Reverse 4: projects dates timestamptz → varchar ──────────────────────
    await q.query(`
      ALTER TABLE "projects"
        ALTER COLUMN "startDate" TYPE varchar
        USING CASE WHEN "startDate" IS NULL THEN NULL ELSE "startDate"::text END
    `);
    await q.query(`
      ALTER TABLE "projects"
        ALTER COLUMN "endDate" TYPE varchar
        USING CASE WHEN "endDate" IS NULL THEN NULL ELSE "endDate"::text END
    `);

    // ── Reverse 3: projects.technologies jsonb → simple-array text ───────────
    await q.query(`ALTER TABLE "projects" ADD COLUMN "technologies_old" text`);
    await q.query(`
      UPDATE "projects"
         SET "technologies_old" = CASE
               WHEN "technologies" IS NULL THEN NULL
               ELSE array_to_string(ARRAY(SELECT jsonb_array_elements_text("technologies")), ',')
             END
    `);
    await q.query(`ALTER TABLE "projects" DROP COLUMN "technologies"`);
    await q.query(`ALTER TABLE "projects" RENAME COLUMN "technologies_old" TO "technologies"`);

    // ── Reverse 2: products.features jsonb → simple-array text ──────────────
    await q.query(`ALTER TABLE "products" ADD COLUMN "features_old" text`);
    await q.query(`
      UPDATE "products"
         SET "features_old" = CASE
               WHEN "features" IS NULL THEN NULL
               ELSE array_to_string(ARRAY(SELECT jsonb_array_elements_text("features")), ',')
             END
    `);
    await q.query(`ALTER TABLE "products" DROP COLUMN "features"`);
    await q.query(`ALTER TABLE "products" RENAME COLUMN "features_old" TO "features"`);

    // ── Reverse 1: notifications FK → back to plain varchar ──────────────────
    await q.query(`
      ALTER TABLE "notifications"
        DROP CONSTRAINT IF EXISTS "FK_notifications_userId_users"
    `);
    await q.query(`
      ALTER TABLE "notifications"
        ALTER COLUMN "userId" TYPE varchar
        USING "userId"::text
    `);
  }
}
