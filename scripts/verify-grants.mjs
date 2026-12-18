/**
 * Anon (mehmon) funksiya grantlarini tekshiradi.
 *
 *   node scripts/verify-grants.mjs
 *
 * Allowlist bitta joyda yashaydi: `20261218220000_lock_anon_function_grants.sql`
 * ichidagi `v_allow` massivi. Shu faylga nom qo'shsangiz — darvoza o'sha nomni
 * mehmonga ochiq deb kutadi, o'chirsangiz — yopiq bo'lishini talab qiladi.
 *
 * Qizil holatlar:
 *   * allowlist'dan tashqari biror public funksiya mehmonga ochiq qolsa;
 *   * allowlist'dagi funksiya yopilib qolsa (mehmon sahifasi shu bilan qulaydi).
 *
 * Lokal PGlite stackida `anon` roli yo'q — shim rollarni o'zi taqlid qiladi,
 * shuning uchun darvoza PROD bazasiga qaraydi va CI'da ishga tushirilmaydi
 * (token gitignore'da).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIGRATION = path.join('supabase', 'migrations', '20261218220000_lock_anon_function_grants.sql');

function allowlist() {
  const sql = readFileSync(path.join(ROOT, MIGRATION), 'utf8');
  const block = sql.match(/v_allow\s+text\[\]\s*:=\s*ARRAY\[(.*?)\];/s);
  if (!block) {
    console.error(`Migratsiyada v_allow massivi topilmadi: ${MIGRATION}`);
    process.exit(1);
  }
  return [...new Set([...block[1].matchAll(/'([a-z_]+)'/g)].map(m => m[1]))];
}

const names = allowlist();
const values = names.map(n => `('${n}')`).join(',');

const sql = `
WITH allow(name) AS (VALUES ${values}),
procs AS (
  SELECT p.oid, p.proname,
         has_function_privilege('anon', p.oid, 'EXECUTE')          AS a,
         has_function_privilege('authenticated', p.oid, 'EXECUTE') AS u,
         has_function_privilege('service_role', p.oid, 'EXECUTE')  AS s
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public' AND p.prokind IN ('f', 'p')
)
SELECT 'left_anon' AS k, coalesce(string_agg(DISTINCT proname, ', '), '') AS v FROM procs WHERE a AND proname NOT IN (SELECT name FROM allow)
UNION ALL SELECT 'missing_allow', coalesce(string_agg(DISTINCT proname, ', '), '') FROM procs WHERE proname IN (SELECT name FROM allow) AND NOT a
UNION ALL SELECT 'open_allow', count(*) FILTER (WHERE a AND proname IN (SELECT name FROM allow))::text FROM procs
UNION ALL SELECT 'anon_total', count(*) FILTER (WHERE a)::text FROM procs
UNION ALL SELECT 'auth_total', count(*) FILTER (WHERE u)::text FROM procs
UNION ALL SELECT 'svc_total', count(*) FILTER (WHERE s)::text FROM procs;`;

const outDir = path.join(ROOT, '.cache');
if (!existsSync(outDir)) mkdirSync(outDir);
const outFile = path.join('.cache', 'verify-grants.json');

const out = execFileSync(
  process.execPath,
  [path.join(ROOT, 'scripts', 'apply-prod-sql.mjs'), '--sql', sql, '--out', outFile],
  { encoding: 'utf8', cwd: ROOT }
);
if (out && !out.includes('Yozildi')) console.log(out.trim());

const rows = JSON.parse(readFileSync(path.join(ROOT, outFile), 'utf8'));
const get = k => rows.find(r => r.k === k)?.v ?? '';

console.log(`allowlist: ${names.length} ta nom (${names.join(', ')})`);
console.log(`mehmonga ochiq funksiya soni: ${get('anon_total')} (ruxsat etilgan shakllar: ${get('open_allow')})`);
console.log(`authenticated: ${get('auth_total')}, service_role: ${get('svc_total')}`);

let failed = false;
if (get('left_anon')) {
  console.error(`QIZIL: mehmonga yopilmagan funksiya: ${get('left_anon')}`);
  failed = true;
}
if (get('missing_allow')) {
  console.error(`QIZIL: allowlist funksiyasi yopilgan: ${get('missing_allow')}`);
  failed = true;
}
if (!failed) console.log('OK: mehmon faqat o‘z funksiyalarini chaqira oladi.');
process.exit(failed ? 1 : 0);
