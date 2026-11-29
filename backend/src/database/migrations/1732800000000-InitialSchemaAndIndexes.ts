import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * InitialSchemaAndIndexes — creates all 10 domain tables and B-tree / composite
 * indexes for PostgreSQL (required when DB_SYNC=false in production).
 */
export class InitialSchemaAndIndexes1732800000000 implements MigrationInterface {
  name = 'InitialSchemaAndIndexes1732800000000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    // ── Enums ───────────────────────────────────────────────────────────────
    await q.query(`CREATE TYPE "users_role_enum" AS ENUM ('admin','editor','viewer')`);
    await q.query(`CREATE TYPE "enquiries_status_enum" AS ENUM ('new','read','replied','archived')`);
    await q.query(`CREATE TYPE "careers_type_enum" AS ENUM ('full-time','part-time','contract','remote')`);
    await q.query(`CREATE TYPE "media_mediatype_enum" AS ENUM ('image','document','video','other')`);
    await q.query(`CREATE TYPE "notifications_type_enum" AS ENUM ('info','warning','success','error')`);

    // ── 1. users ────────────────────────────────────────────────────────────
    await q.query(`
      CREATE TABLE "users" (
        "id"        uuid NOT NULL DEFAULT uuid_generate_v4(),
        "firstName" varchar NOT NULL,
        "lastName"  varchar NOT NULL,
        "email"     varchar NOT NULL,
        "password"  varchar NOT NULL,
        "role"      "users_role_enum" NOT NULL DEFAULT 'viewer',
        "avatar"    varchar,
        "isActive"  boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_users_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_users_email" UNIQUE ("email")
      )
    `);
    await q.query(`CREATE INDEX "IDX_users_role_isActive" ON "users" ("role", "isActive")`);

    // ── 2. pages ────────────────────────────────────────────────────────────
    await q.query(`
      CREATE TABLE "pages" (
        "id"              uuid NOT NULL DEFAULT uuid_generate_v4(),
        "status"          varchar NOT NULL DEFAULT 'active',
        "createdAt"       TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt"       TIMESTAMP NOT NULL DEFAULT now(),
        "slug"            varchar NOT NULL,
        "publishedAt"     TIMESTAMP,
        "title"           varchar NOT NULL,
        "content"         text,
        "metaTitle"       varchar,
        "metaDescription" text,
        CONSTRAINT "PK_pages_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_pages_slug" UNIQUE ("slug")
      )
    `);
    await q.query(`CREATE INDEX "IDX_pages_status_publishedAt" ON "pages" ("status", "publishedAt" DESC)`);

    // ── 3. services ─────────────────────────────────────────────────────────
    await q.query(`
      CREATE TABLE "services" (
        "id"          uuid NOT NULL DEFAULT uuid_generate_v4(),
        "status"      varchar NOT NULL DEFAULT 'active',
        "createdAt"   TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt"   TIMESTAMP NOT NULL DEFAULT now(),
        "slug"        varchar NOT NULL,
        "publishedAt" TIMESTAMP,
        "name"        varchar NOT NULL,
        "description" text,
        "icon"        varchar,
        "sortOrder"   integer NOT NULL DEFAULT 0,
        CONSTRAINT "PK_services_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_services_slug" UNIQUE ("slug")
      )
    `);
    await q.query(`CREATE INDEX "IDX_services_status_sortOrder" ON "services" ("status", "sortOrder")`);

    // ── 4. products ─────────────────────────────────────────────────────────
    await q.query(`
      CREATE TABLE "products" (
        "id"               uuid NOT NULL DEFAULT uuid_generate_v4(),
        "status"           varchar NOT NULL DEFAULT 'active',
        "createdAt"        TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt"        TIMESTAMP NOT NULL DEFAULT now(),
        "slug"             varchar NOT NULL,
        "publishedAt"      TIMESTAMP,
        "name"             varchar NOT NULL,
        "description"      text,
        "shortDescription" varchar,
        "features"         text,
        "imageUrl"         varchar,
        "sortOrder"        integer NOT NULL DEFAULT 0,
        CONSTRAINT "PK_products_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_products_slug" UNIQUE ("slug")
      )
    `);
    await q.query(`CREATE INDEX "IDX_products_status_sortOrder" ON "products" ("status", "sortOrder")`);

    // ── 5. projects ─────────────────────────────────────────────────────────
    await q.query(`
      CREATE TABLE "projects" (
        "id"           uuid NOT NULL DEFAULT uuid_generate_v4(),
        "status"       varchar NOT NULL DEFAULT 'active',
        "createdAt"    TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt"    TIMESTAMP NOT NULL DEFAULT now(),
        "slug"         varchar NOT NULL,
        "publishedAt"  TIMESTAMP,
        "title"        varchar NOT NULL,
        "client"       varchar,
        "description"  text,
        "technologies" text,
        "imageUrl"     varchar,
        "startDate"    varchar,
        "endDate"      varchar,
        "isFeatured"   boolean NOT NULL DEFAULT false,
        CONSTRAINT "PK_projects_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_projects_slug" UNIQUE ("slug")
      )
    `);
    await q.query(`CREATE INDEX "IDX_projects_status_isFeatured" ON "projects" ("status", "isFeatured")`);

    // ── 6. enquiries ────────────────────────────────────────────────────────
    await q.query(`
      CREATE TABLE "enquiries" (
        "id"          uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name"        varchar NOT NULL,
        "email"       varchar NOT NULL,
        "phone"       varchar,
        "subject"     varchar NOT NULL,
        "message"     text NOT NULL,
        "serviceType" varchar,
        "status"      "enquiries_status_enum" NOT NULL DEFAULT 'new',
        "createdAt"   TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_enquiries_id" PRIMARY KEY ("id")
      )
    `);
    await q.query(`CREATE INDEX "IDX_enquiries_status_createdAt" ON "enquiries" ("status", "createdAt" DESC)`);
    await q.query(`CREATE INDEX "IDX_enquiries_email" ON "enquiries" ("email")`);

    // ── 7. careers ──────────────────────────────────────────────────────────
    await q.query(`
      CREATE TABLE "careers" (
        "id"           uuid NOT NULL DEFAULT uuid_generate_v4(),
        "status"       varchar NOT NULL DEFAULT 'active',
        "createdAt"    TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt"    TIMESTAMP NOT NULL DEFAULT now(),
        "title"        varchar NOT NULL,
        "department"   varchar NOT NULL,
        "location"     varchar NOT NULL,
        "type"         "careers_type_enum" NOT NULL DEFAULT 'full-time',
        "description"  text,
        "requirements" text,
        "salary"       varchar,
        "isRemote"     boolean NOT NULL DEFAULT false,
        CONSTRAINT "PK_careers_id" PRIMARY KEY ("id")
      )
    `);
    await q.query(`CREATE INDEX "IDX_careers_status_department" ON "careers" ("status", "department")`);
    await q.query(`CREATE INDEX "IDX_careers_type" ON "careers" ("type")`);

    // ── 8. media ────────────────────────────────────────────────────────────
    await q.query(`
      CREATE TABLE "media" (
        "id"           uuid NOT NULL DEFAULT uuid_generate_v4(),
        "status"       varchar NOT NULL DEFAULT 'active',
        "createdAt"    TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt"    TIMESTAMP NOT NULL DEFAULT now(),
        "filename"     varchar NOT NULL,
        "originalName" varchar NOT NULL,
        "mimeType"     varchar NOT NULL,
        "size"         bigint NOT NULL,
        "path"         varchar NOT NULL,
        "url"          varchar NOT NULL,
        "folder"       varchar NOT NULL DEFAULT 'general',
        "mediaType"    "media_mediatype_enum" NOT NULL DEFAULT 'other',
        CONSTRAINT "PK_media_id" PRIMARY KEY ("id")
      )
    `);
    await q.query(`CREATE INDEX "IDX_media_folder_mediaType" ON "media" ("folder", "mediaType")`);
    await q.query(`CREATE INDEX "IDX_media_createdAt" ON "media" ("createdAt" DESC)`);

    // ── 9. notifications ────────────────────────────────────────────────────
    await q.query(`
      CREATE TABLE "notifications" (
        "id"        uuid NOT NULL DEFAULT uuid_generate_v4(),
        "status"    varchar NOT NULL DEFAULT 'active',
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "title"     varchar NOT NULL,
        "body"      text NOT NULL,
        "type"      "notifications_type_enum" NOT NULL DEFAULT 'info',
        "userId"    varchar,
        "isRead"    boolean NOT NULL DEFAULT false,
        CONSTRAINT "PK_notifications_id" PRIMARY KEY ("id")
      )
    `);
    await q.query(`CREATE INDEX "IDX_notifications_user_read_created" ON "notifications" ("userId", "isRead", "createdAt" DESC)`);
    await q.query(`CREATE INDEX "IDX_notifications_createdAt" ON "notifications" ("createdAt" DESC)`);
  }

  public async down(q: QueryRunner): Promise<void> {
    for (const t of ['notifications', 'media', 'careers', 'enquiries', 'projects', 'products', 'services', 'pages', 'users']) {
      await q.query(`DROP TABLE IF EXISTS "${t}" CASCADE`);
    }
    for (const e of ['notifications_type_enum', 'media_mediatype_enum', 'careers_type_enum', 'enquiries_status_enum', 'users_role_enum']) {
      await q.query(`DROP TYPE IF EXISTS "${e}"`);
    }
  }
}
