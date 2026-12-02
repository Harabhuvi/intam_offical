/**
 * PostgreSQL Query Plan Verification Script (EXPLAIN ANALYZE / BUFFERS)
 *
 * Equivalent to MongoDB explain("executionStats") for our PostgreSQL + TypeORM stack.
 * Run after configuring valid DB credentials in backend/.env and running migrations:
 *
 *   npm run db:explain
 *
 * Inspects every critical query pattern across all 11 modules, prints the root scan
 * node(s), index name used, planning/execution time, and flags unexpected Seq Scans.
 */
import 'dotenv/config';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { Client } = require('pg') as { Client: new (cfg: Record<string, unknown>) => any };

export interface ExplainCheck {
  module?: string;
  name: string;
  expectedIndex: string;
  sql: string;
  params?: unknown[];
}

const makeCheck = (
  module: string,
  name: string,
  expectedIndex: string,
  sql: string,
  params?: unknown[],
): ExplainCheck => ({ module, name, expectedIndex, sql, params });

const SAMPLE_UUID = '00000000-0000-0000-0000-000000000001';

const CHECKS: ExplainCheck[] = [
  makeCheck('Auth / Users', 'Login lookup by unique email', 'UQ_users_email',
    `SELECT id, email, password, role, "isActive" FROM users WHERE email = $1`, ['admin@intamsolutions.com']),
  makeCheck('Users', 'Filter active admins', 'IDX_users_role_isActive',
    `SELECT id, "firstName", "lastName", email, role FROM users WHERE role = $1 AND "isActive" = true LIMIT 10`, ['admin']),
  makeCheck('Pages / CMS', 'Lookup page by unique slug', 'UQ_pages_slug',
    `SELECT * FROM pages WHERE slug = $1`, ['about']),
  makeCheck('Pages / CMS', 'List published pages (projected, sorted)', 'IDX_pages_status_publishedAt',
    `SELECT id, title, slug, status, "publishedAt" FROM pages WHERE status = 'published' ORDER BY "publishedAt" DESC LIMIT 10`),
  makeCheck('Services', 'List active services ordered by sortOrder', 'IDX_services_status_sortOrder',
    `SELECT id, name, slug, icon, "sortOrder" FROM services WHERE status = 'active' ORDER BY "sortOrder" ASC LIMIT 20`),
  makeCheck('Products', 'List published products ordered by sortOrder', 'IDX_products_status_sortOrder',
    `SELECT id, name, slug, "sortOrder" FROM products WHERE status = 'published' ORDER BY "sortOrder" ASC LIMIT 10`),
  makeCheck('Projects', 'Featured published projects showcase', 'IDX_projects_status_isFeatured',
    `SELECT id, title, slug, client FROM projects WHERE status = 'published' AND "isFeatured" = true LIMIT 12`),
  makeCheck('Enquiries', 'Admin inbox: new enquiries newest-first (projected)', 'IDX_enquiries_status_createdAt',
    `SELECT id, name, email, subject, status, "createdAt" FROM enquiries WHERE status = 'new' ORDER BY "createdAt" DESC LIMIT 20`),
  makeCheck('Careers', 'Open postings by department', 'IDX_careers_status_department',
    `SELECT id, title, department, location, type FROM careers WHERE status = 'active' AND department = $1 LIMIT 20`, ['Engineering']),
  makeCheck('Media', 'List assets by folder and mediaType', 'IDX_media_folder_mediaType',
    `SELECT id, filename, url, folder, "mediaType" FROM media WHERE folder = $1 AND "mediaType" = 'image' LIMIT 20`, ['general']),
  makeCheck('Notifications', 'User unread inbox newest-first', 'IDX_notifications_user_read_created',
    `SELECT id, title, body, type, "isRead", "createdAt" FROM notifications WHERE "userId" = $1 AND "isRead" = false ORDER BY "createdAt" DESC LIMIT 20`, [SAMPLE_UUID]),
  makeCheck('Careers', 'findOpen() — status + createdAt sort (new IDX_careers_status_createdAt)', 'IDX_careers_status_createdAt',
    `SELECT id, title, department, location, type FROM careers WHERE status = 'active' ORDER BY "createdAt" DESC LIMIT 100`),
  makeCheck('Notifications', 'findByUser() — userId filter only (no isRead), composite index used as prefix', 'IDX_notifications_user_read_created',
    `SELECT id, title, body, type, "isRead", "createdAt" FROM notifications WHERE "userId" = $1 ORDER BY "createdAt" DESC LIMIT 20`, [SAMPLE_UUID]),
  makeCheck('Media', 'findAll() — folder filter only (prefix of composite index)', 'IDX_media_folder_mediaType',
    `SELECT id, filename, "originalName", "mimeType", size, url, folder, "mediaType", status, "createdAt" FROM media WHERE folder = $1 LIMIT 20`, ['general']),
  makeCheck('Pages / CMS', 'findAll() — list projected columns (no content/metaDescription)', 'IDX_pages_status_publishedAt',
    `SELECT id, title, slug, status, "metaTitle", "publishedAt", "createdAt", "updatedAt" FROM pages WHERE status = 'published' ORDER BY "publishedAt" DESC LIMIT 10`),
];

export function collectPlanNodes(plan: any, out: string[] = []): string[] {
  if (!plan) return out;
  const idx = plan['Index Name'] ? ` [${plan['Index Name']}]` : '';
  out.push(`${plan['Node Type']}${idx}`);
  for (const child of plan.Plans ?? []) collectPlanNodes(child, out);
  return out;
}

export function createExplainClient(database = process.env.DB_NAME ?? 'intam_db') {
  return new Client({
    host:     process.env.DB_HOST ?? 'localhost',
    port:     Number.parseInt(process.env.DB_PORT ?? '5432', 10),
    user:     process.env.DB_USER ?? 'postgres',
    password: process.env.DB_PASSWORD ?? '',
    database,
  });
}

async function main() {
  const client = createExplainClient();

  await client.connect();
  console.log('Connected to PostgreSQL — running EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)...\n');

  for (const check of CHECKS) {
    const res  = await client.query(`EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${check.sql}`, check.params ?? []);
    const root = res.rows[0]['QUERY PLAN'][0];
    const nodes = collectPlanNodes(root.Plan);
    const usedIndex = nodes.some((n) => n.includes('Index'));
    console.log(`[${usedIndex ? 'INDEX' : 'SCAN '}] ${check.module} — ${check.name}`);
    console.log(`        Expected: ${check.expectedIndex}`);
    console.log(`        Plan:     ${nodes.join(' -> ')}`);
    console.log(`        Time:     plan=${root['Planning Time']}ms exec=${root['Execution Time']}ms\n`);
  }

  await client.end();
}

if (require.main === module) {
  main().catch((err) => {
    console.error('EXPLAIN script failed:', err.message);
    process.exit(1);
  });
}
