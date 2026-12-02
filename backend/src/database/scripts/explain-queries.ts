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

interface Check {
  module: string;
  name: string;
  expectedIndex: string;
  sql: string;
  params?: unknown[];
}

const CHECKS: Check[] = [
  {
    module: 'Auth / Users',
    name: 'Login lookup by unique email',
    expectedIndex: 'UQ_users_email',
    sql: `SELECT id, email, password, role, "isActive" FROM users WHERE email = $1`,
    params: ['admin@intamsolutions.com'],
  },
  {
    module: 'Users',
    name: 'Filter active admins',
    expectedIndex: 'IDX_users_role_isActive',
    sql: `SELECT id, "firstName", "lastName", email, role FROM users WHERE role = $1 AND "isActive" = true LIMIT 10`,
    params: ['admin'],
  },
  {
    module: 'Pages / CMS',
    name: 'Lookup page by unique slug',
    expectedIndex: 'UQ_pages_slug',
    sql: `SELECT * FROM pages WHERE slug = $1`,
    params: ['about'],
  },
  {
    module: 'Pages / CMS',
    name: 'List published pages (projected, sorted)',
    expectedIndex: 'IDX_pages_status_publishedAt',
    sql: `SELECT id, title, slug, status, "publishedAt" FROM pages WHERE status = 'published' ORDER BY "publishedAt" DESC LIMIT 10`,
  },
  {
    module: 'Services',
    name: 'List active services ordered by sortOrder',
    expectedIndex: 'IDX_services_status_sortOrder',
    sql: `SELECT id, name, slug, icon, "sortOrder" FROM services WHERE status = 'active' ORDER BY "sortOrder" ASC LIMIT 20`,
  },
  {
    module: 'Products',
    name: 'List published products ordered by sortOrder',
    expectedIndex: 'IDX_products_status_sortOrder',
    sql: `SELECT id, name, slug, "sortOrder" FROM products WHERE status = 'published' ORDER BY "sortOrder" ASC LIMIT 10`,
  },
  {
    module: 'Projects',
    name: 'Featured published projects showcase',
    expectedIndex: 'IDX_projects_status_isFeatured',
    sql: `SELECT id, title, slug, client FROM projects WHERE status = 'published' AND "isFeatured" = true LIMIT 12`,
  },
  {
    module: 'Enquiries',
    name: 'Admin inbox: new enquiries newest-first (projected)',
    expectedIndex: 'IDX_enquiries_status_createdAt',
    sql: `SELECT id, name, email, subject, status, "createdAt" FROM enquiries WHERE status = 'new' ORDER BY "createdAt" DESC LIMIT 20`,
  },
  {
    module: 'Careers',
    name: 'Open postings by department',
    expectedIndex: 'IDX_careers_status_department',
    sql: `SELECT id, title, department, location, type FROM careers WHERE status = 'active' AND department = $1 LIMIT 20`,
    params: ['Engineering'],
  },
  {
    module: 'Media',
    name: 'List assets by folder and mediaType',
    expectedIndex: 'IDX_media_folder_mediaType',
    sql: `SELECT id, filename, url, folder, "mediaType" FROM media WHERE folder = $1 AND "mediaType" = 'image' LIMIT 20`,
    params: ['general'],
  },
  {
    module: 'Notifications',
    name: 'User unread inbox newest-first',
    expectedIndex: 'IDX_notifications_user_read_created',
    sql: `SELECT id, title, body, type, "isRead", "createdAt" FROM notifications WHERE "userId" = $1 AND "isRead" = false ORDER BY "createdAt" DESC LIMIT 20`,
    params: ['00000000-0000-0000-0000-000000000001'],
  },
  // ─── Additional checks added during query optimization pass ─────────────────
  {
    module: 'Careers',
    name: 'findOpen() — status + createdAt sort (new IDX_careers_status_createdAt)',
    expectedIndex: 'IDX_careers_status_createdAt',
    sql: `SELECT id, title, department, location, type FROM careers WHERE status = 'active' ORDER BY "createdAt" DESC LIMIT 100`,
  },
  {
    module: 'Notifications',
    name: 'findByUser() — userId filter only (no isRead), composite index used as prefix',
    expectedIndex: 'IDX_notifications_user_read_created',
    sql: `SELECT id, title, body, type, "isRead", "createdAt" FROM notifications WHERE "userId" = $1 ORDER BY "createdAt" DESC LIMIT 20`,
    params: ['00000000-0000-0000-0000-000000000001'],
  },
  {
    module: 'Media',
    name: 'findAll() — folder filter only (prefix of composite index)',
    expectedIndex: 'IDX_media_folder_mediaType',
    sql: `SELECT id, filename, "originalName", "mimeType", size, url, folder, "mediaType", status, "createdAt" FROM media WHERE folder = $1 LIMIT 20`,
    params: ['general'],
  },
  {
    module: 'Pages / CMS',
    name: 'findAll() — list projected columns (no content/metaDescription)',
    expectedIndex: 'IDX_pages_status_publishedAt',
    sql: `SELECT id, title, slug, status, "metaTitle", "publishedAt", "createdAt", "updatedAt" FROM pages WHERE status = 'published' ORDER BY "publishedAt" DESC LIMIT 10`,
  },
];

function collectNodes(plan: any, out: string[] = []): string[] {
  if (!plan) return out;
  const idx = plan['Index Name'] ? ` [${plan['Index Name']}]` : '';
  out.push(`${plan['Node Type']}${idx}`);
  for (const child of plan.Plans ?? []) collectNodes(child, out);
  return out;
}

async function main() {
  const client = new Client({
    host:     process.env.DB_HOST ?? 'localhost',
    port:     Number.parseInt(process.env.DB_PORT ?? '5432', 10),
    user:     process.env.DB_USER ?? 'postgres',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'intam_db',
  });

  await client.connect();
  console.log('Connected to PostgreSQL — running EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)...\n');

  for (const check of CHECKS) {
    const res  = await client.query(`EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${check.sql}`, check.params ?? []);
    const root = res.rows[0]['QUERY PLAN'][0];
    const nodes = collectNodes(root.Plan);
    const usedIndex = nodes.some((n) => n.includes('Index'));
    console.log(`[${usedIndex ? 'INDEX' : 'SCAN '}] ${check.module} — ${check.name}`);
    console.log(`        Expected: ${check.expectedIndex}`);
    console.log(`        Plan:     ${nodes.join(' -> ')}`);
    console.log(`        Time:     plan=${root['Planning Time']}ms exec=${root['Execution Time']}ms\n`);
  }

  await client.end();
}

main().catch((err) => {
  console.error('EXPLAIN script failed:', err.message);
  process.exit(1);
});
