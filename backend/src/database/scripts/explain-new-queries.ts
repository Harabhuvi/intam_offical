/**
 * Targeted EXPLAIN script for new query patterns added during optimization pass.
 * Runs against postgres_test (safe, never touches dev or prod data).
 *
 * Usage:
 *   cd backend
 *   npx ts-node src/database/scripts/explain-new-queries.ts
 */
import 'dotenv/config';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { Client } = require('pg') as { Client: new (cfg: Record<string, unknown>) => any };

interface Check {
  name: string;
  expectedIndex: string;
  sql: string;
  params?: unknown[];
}

const CHECKS: Check[] = [
  {
    name: 'careers.findOpen() — WHERE status ORDER BY createdAt DESC (new index)',
    expectedIndex: 'IDX_careers_status_createdAt',
    sql: `SELECT id, title, department, location, type FROM careers WHERE status = 'active' ORDER BY "createdAt" DESC LIMIT 100`,
  },
  {
    name: 'notifications.findByUser() — userId only, composite prefix',
    expectedIndex: 'IDX_notifications_user_read_created',
    sql: `SELECT id, title, body, type, "isRead", "createdAt" FROM notifications WHERE "userId" = $1 ORDER BY "createdAt" DESC LIMIT 20`,
    params: ['00000000-0000-0000-0000-000000000001'],
  },
  {
    name: 'media.findAll() — folder only (prefix of composite index)',
    expectedIndex: 'IDX_media_folder_mediaType',
    sql: `SELECT id, filename, "originalName", "mimeType", size, url, folder, "mediaType", status, "createdAt" FROM media WHERE folder = $1 LIMIT 20`,
    params: ['general'],
  },
  {
    name: 'pages.findAll() — projected columns (no content/metaDescription)',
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
    database: 'postgres_test',   // Always safe test DB
  });

  await client.connect();
  console.log('Connected to postgres_test — running EXPLAIN (ANALYZE, FORMAT JSON)...\n');

  let allPassed = true;
  for (const check of CHECKS) {
    const res   = await client.query(
      `EXPLAIN (ANALYZE, FORMAT JSON) ${check.sql}`,
      check.params ?? [],
    );
    const root  = res.rows[0]['QUERY PLAN'][0];
    const nodes = collectNodes(root.Plan);
    const usedIndex = nodes.some((n) => n.includes('Index') || n.includes('Bitmap'));
    const hasSort   = nodes.some((n) => n === 'Sort');
    if (!usedIndex) allPassed = false;

    console.log(`[${usedIndex ? 'INDEX' : 'SCAN '}] ${check.name}`);
    console.log(`        Expected : ${check.expectedIndex}`);
    console.log(`        Plan     : ${nodes.join(' -> ')}${hasSort ? ' ⚠ Sort node present' : ''}`);
    console.log(`        Timing   : plan=${root['Planning Time'].toFixed(3)}ms exec=${root['Execution Time'].toFixed(3)}ms\n`);
  }

  await client.end();
  if (!allPassed) {
    console.error('⚠  One or more queries used a sequential scan — review index coverage.');
    process.exit(1);
  }
  console.log('✓ All queries use index scans.');
}

main().catch((err) => {
  console.error('EXPLAIN script failed:', err.message);
  process.exit(1);
});
