// Supabase'ga o'tish uchun tayyorlov vositasi.
//
//   node local-stack/supabase-prepare.mjs            -> sxema + seed SQL yaratadi
//   node local-stack/supabase-prepare.mjs --validate -> yangi PGlite bazada sinaydi
//
// Chiqish (supabase/generated/):
//   schema-full.sql — supabase/migrations/*.sql + supabase/seed.sql birlashtirilgan
//   seed-data.sql   — faqat UNIVERSITETLAR registri (seed.sql'da yo'q qism) +
//                     rasm atributsiyalari upsert'i
// Kasblar, kategoriyalar, test savollari seed.sql'dan keladi (yozilmasa
// yangi bazada id'lari mos kelmaydi). Foydalanuvchi hisoblari va shaxsiy
// ma'lumotlar hech qachon export qilinmaydi.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const MIGRATIONS_DIR = join(ROOT, 'supabase', 'migrations');
const SEED_SQL = join(ROOT, 'supabase', 'seed.sql');
const OUT_DIR = join(ROOT, 'supabase', 'generated');

const STACK_URL = process.env.KELESHEK_STACK_URL
  ?? `http://127.0.0.1:${process.env.KELESHEK_STACK_PORT ?? 54321}`;
const ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiJ9.unconfigured-client';

const PAGE = 2000;
const STATEMENT_SEP = '\n-- >>> STATEMENT <<<\n';

// seed.sql 18 ta universitetni o'z id'lari bilan kiritadi — upsert slug
// bo'yicha: mavjud qatorga rasm atributsiyalari yoziladi, yangi 199 ta
// qo'shiladi. Boshqa maydonlar seed versiyasida qoladi (FK izchilligi uchun).
const UPSERT_COLS = ['image', 'image_credit', 'image_license', 'image_source_url', 'image_updated_at'];

async function fetchTable(table) {
  const rows = [];
  for (let offset = 0; ; offset += PAGE) {
    const url = `${STACK_URL}/rest/v1/${table}?select=*&limit=${PAGE}&offset=${offset}`;
    const res = await fetch(url, { headers: { apikey: ANON_KEY } });
    if (!res.ok) throw new Error(`${table}: HTTP ${res.status} ${await res.text()}`);
    const batch = await res.json();
    rows.push(...batch);
    if (batch.length < PAGE) break;
  }
  return rows;
}

function pgArrayLiteral(arr) {
  const enc = v => {
    if (v === null || v === undefined) return 'NULL';
    const s = typeof v === 'string' ? v : JSON.stringify(v);
    return '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
  };
  return '{' + arr.map(enc).join(',') + '}';
}

function sqlValue(v) {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'null';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (Array.isArray(v)) {
    const lit = pgArrayLiteral(v);
    return `'${lit.replace(/'/g, "''")}'`;
  }
  const s = typeof v === 'string' ? v : JSON.stringify(v);
  return `'${s.replace(/'/g, "''")}'`;
}

function insertStatements(table, rows) {
  const out = [];
  for (let i = 0; i < rows.length; i += 50) {
    const chunk = rows.slice(i, i + 50);
    const cols = Object.keys(chunk[0]);
    const values = chunk
      .map(r => `(${cols.map(c => sqlValue(r[c])).join(', ')})`)
      .join(',\n  ');
    const updates = UPSERT_COLS.map(c => `"${c}" = excluded."${c}"`).join(', ');
    out.push(
      `insert into public.${table} (${cols.map(c => `"${c}"`).join(', ')}) values\n  ${values}\n  on conflict (slug) do update set ${updates};`
    );
  }
  return out;
}

function buildSchemaSql() {
  const files = readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith('.sql')).sort();
  const parts = files.map(f =>
    `-- ============================================================\n-- MIGRATSIYA: ${f}\n-- ============================================================\n${readFileSync(join(MIGRATIONS_DIR, f), 'utf8').trim()}`
  );
  if (existsSync(SEED_SQL)) {
    parts.push(
      `-- ============================================================\n-- SEED: supabase/seed.sql (migratsiyalardan keyin, lokal stack bilan bir xil tartib)\n-- ============================================================\n${readFileSync(SEED_SQL, 'utf8').trim()}`
    );
  }
  return parts.join('\n\n') + '\n';
}

async function exportSeed() {
  const rows = await fetchTable('universities');
  const statements = rows.length ? insertStatements('universities', rows) : [];
  const header = [
    `-- KELESHEK AI — Supabase seed (avtomatik generatsiya: ${new Date().toISOString()})`,
    `-- Manba: lokal stack ${STACK_URL}. Faqat universitetlar registri.`,
    `-- Kasblar, kategoriyalar, test savollari — schema-full.sql ichidagi seed.sql'dan keladi.`,
    `-- Foydalanuvchi hisoblari va shaxsiy ma'lumotlar kiritilmagan.`,
    '',
    `-- ---- universities (${rows.length} qator, slug bo'yicha upsert) ----`,
  ];
  return { sql: header.concat(statements.join(STATEMENT_SEP), '').join('\n'), count: rows.length };
}

async function validate(seedSql) {
  const scratch = join(HERE, '.supabase-check-pgdata');
  rmSync(scratch, { recursive: true, force: true });
  const { openStack } = await import('./db.mjs');
  // openStack migratsiyalarni + seed.sql'ni o'zi qo'llaydi — Supabase'dagi
  // "schema-full.sql" natijasi bilan bir xil boshlang'ich holat.
  const stack = await openStack({ dataDir: scratch, reset: true });
  try {
    const statements = seedSql
      .split(STATEMENT_SEP)
      .map(s => s.trim())
      .filter(s => s && !s.split('\n').every(l => !l.trim() || l.trim().startsWith('--')));
    for (const stmt of statements) await stack.query(stmt.replace(/;\s*$/, ''));

    const counts = {};
    for (const t of ['universities', 'career_categories', 'careers', 'assessment_questions', 'assessment_options', 'career_universities']) {
      counts[t] = (await stack.query(`select count(*)::int as n from public.${t}`)).rows[0].n;
    }
    console.table(Object.entries(counts).map(([table, n]) => ({ table, n })));

    // Rasm atributsiyasi saqlanganini tekshirish (lokal bazadagi namuna).
    const withImg = (await stack.query(
      `select count(*)::int as n from public.universities where image is not null`
    )).rows[0].n;
    console.log(`Rasmli universitetlar: ${withImg}`);
    const total = counts.universities;
    if (total < 217) throw new Error(`Kutilgan 217 universitet, bor: ${total}`);
    console.log(`OK — sxema + seed mos keldi (${total} universitet).`);
  } finally {
    await stack.close();
    rmSync(scratch, { recursive: true, force: true });
  }
}

async function main() {
  if (process.argv.includes('--validate')) {
    const seedFile = join(OUT_DIR, 'seed-data.sql');
    if (!existsSync(seedFile)) throw new Error(`seed-data.sql topilmadi (${seedFile}) — avval skriptni flagsiz ishga tushiring.`);
    console.log('Yangi PGlite bazada tekshirilmoqda...');
    await validate(readFileSync(seedFile, 'utf8'));
    return;
  }

  mkdirSync(OUT_DIR, { recursive: true });
  const schemaSql = buildSchemaSql();
  writeFileSync(join(OUT_DIR, 'schema-full.sql'), schemaSql);
  const migCount = readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith('.sql')).length;
  console.log(`schema-full.sql: ${schemaSql.length} bayt (${migCount} migratsiya + seed.sql)`);

  const { sql: seedSql, count } = await exportSeed();
  writeFileSync(join(OUT_DIR, 'seed-data.sql'), seedSql);
  console.log(`seed-data.sql: ${seedSql.length} bayt (${count} universitet)`);
  console.log(`\nChiqish: supabase/generated/ — Supabase SQL editor'da KETMA-KET bajaring:\n  1) schema-full.sql  2) seed-data.sql`);
}

await main();
