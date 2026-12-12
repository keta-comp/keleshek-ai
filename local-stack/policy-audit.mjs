/**
 * RLS/guard auditi: maʼlumot bazasidagi haqiqiy siyosatlarni oʻqib chiqadi va
 * “himoyalanmagan yozuv yoʻllari”ni qoldiradi.
 *
 * Ishlatish:  node local-stack/policy-audit.mjs
 *
 * Server ishlayotganda ISHLAMAYDI: yozuvlar ostidagi `pgdata` nusxasi nomuvofiq
 * chiqadi va PGlite `mutex already locked` / `Aborted()` bilan qulaydi.
 * Avval serverni toʻxtating (AGENTS.md dagi ogohlantirish).
 */
import { cpSync, rmSync, existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { openStack } from './db.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
// `KELESHEK_PGDATA` bilan ochilgan bazani tekshirish mumkin bo'lsin —
// aks holda audit doim `local-stack/pgdata` nusxasini oladi.
const SOURCE = process.env.KELESHEK_PGDATA
  ? resolve(process.env.KELESHEK_PGDATA)
  : join(HERE, 'pgdata');
const COPY = join(HERE, `pgdata-audit-${randomBytes(4).toString('hex')}`);
cpSync(SOURCE, COPY, { recursive: true });
const stack = await openStack({ dataDir: COPY });
const done = code => stack.close().finally(() => rmSync(COPY, { recursive: true, force: true })).then(code);

const { rows: noRls } = await stack.query(`
  select c.relname as t, c.relforcerowsecurity as force
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r','p') and c.relrowsecurity = false
  order by 1
`);

const { rows: policies } = await stack.query(`
  select tablename, policyname, cmd, roles::text as roles, qual, with_check
  from pg_policies where schemaname = 'public' order by tablename, cmd, policyname
`);

const { rows: guards } = await stack.query(`
  select c.relname as t, p.proname as fn, p.prosrc as src
  from pg_trigger tr
  join pg_class c on c.oid = tr.tgrelid
  join pg_namespace n on n.oid = c.relnamespace
  join pg_proc p on p.oid = tr.tgfoid
  where n.nspname = 'public' and not tr.tgisinternal
`);

const { rows: trust } = await stack.query(`
  select table_name as t, column_name as c from information_schema.columns
  where table_schema = 'public'
    and column_name in ('is_verified','is_active','status','role','rating','review_count','payment_status',
                        'amount','verified_at','verified_by','moderation_status','completed','progress')
  order by 1, 2
`);

const constantTrue = policies.filter(
  p => ['true'].includes((p.qual ?? '').replace(/[() ]/g, '')) || ['true'].includes((p.with_check ?? '').replace(/[() ]/g, ''))
);
const writePolicies = policies.filter(p => ['INSERT', 'UPDATE', 'DELETE', 'ALL'].includes(p.cmd));
const byTable = new Map();
for (const p of writePolicies) byTable.set(p.tablename, [...(byTable.get(p.tablename) ?? []), p]);

console.log(`Jadvallar: RLS yoʻq — ${noRls.length ? noRls.map(r => `${r.t}${r.force ? ' (FORCE)' : ''}`).join(', ') : 'none (barchasida RLS yoqilgan)'}`);

console.log('\n== Doimiy “true” shartli siyosatlar ==');
if (!constantTrue.length) console.log('  (none)');
for (const p of constantTrue) {
  const side = ['true'].includes((p.qual ?? '').replace(/[() ]/g, '')) ? 'USING' : 'WITH CHECK';
  console.log(`  ${p.tablename}.${p.policyname} [${p.cmd}] ${side} — ${p.roles}`);
}

console.log('\n== Yozuv siyosatlari va ularning guard triggerlari ==');
const guardsByTable = new Map();
for (const g of guards) guardsByTable.set(g.t, [...(guardsByTable.get(g.t) ?? []), g]);
for (const [table, rows] of byTable) {
  const tableGuards = guardsByTable.get(table) ?? [];
  const named = tableGuards.filter(g => /auth\.uid|is_admin/.test(g.src)).map(g => g.fn);
  const checked = rows.filter(r => r.with_check && r.with_check !== 'null').length;
  console.log(
    `  ${table}: ${rows.map(r => `${r.cmd.toLowerCase()}(${r.with_check ? 'check' : 'using-only'})`).join(', ')}` +
      ` | triggerlar: ${tableGuards.map(g => g.fn).join(', ') || '—'}` +
      (named.length ? ` (auth tekshiradi: ${named.join(', ')})` : '') +
      ` | alohida WITH CHECK: ${checked}/${rows.length}`
  );
}
console.log(
  '  “using-only” — siyosatda alohida WITH CHECK yoʻq, Postgres USING ifodasini ' +
    'yangi qiymatlarga ham qoʻyadi (FOR ALL/UPDATE uchun xavfsiz).'
);

console.log('\n== Ishonch ustunlari qayerda himoyalangan ==');
// Bir tirnoq ichidagi matn — qiymat, ustun emas: `status = 'completed'`
// ustunni himoyalamaydi, shuning uchun ularni chiqarib tashlab izlaymiz.
const stripLiterals = s => (s ?? '').replace(/'[^']*'/g, "''");
const mentions = (expr, col) => new RegExp(`\\b${col}\\b`, 'i').test(stripLiterals(expr));
let last = '';
for (const { t, c } of trust) {
  if (t !== last) {
    process.stdout.write(`\n  ${t}:`);
    last = t;
  }
  const covered =
    guards.some(g => g.t === t && mentions(g.src, c)) ||
    policies.some(p => p.tablename === t && p.cmd !== 'SELECT' && (mentions(p.with_check, c) || mentions(p.qual, c)));
  process.stdout.write(` ${c}${covered ? '✓' : '!'}`);
}
console.log('\n  (✓ — trigger/siyosatda nom bilan tekshiriladi, ! — faqat qator egalligiga bogʻliq)');

process.exit(await done(0));
