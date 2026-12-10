/**
 * seed.sql ni vaqoncha bir nusxa bazaga yoyib, natijani tekshiradi.
 * Ishga tushirish: node local-stack/seedcheck.mjs
 */
import { rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { openStack } from './db.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const dir = join(HERE, 'pgdata-seedcheck');
rmSync(dir, { recursive: true, force: true });

const stack = await openStack({ dataDir: dir, reset: true });

const tables = await stack.query(`
  select table_name
  from information_schema.tables
  where table_schema='public' and table_type='BASE TABLE'
  order by table_name
`);

console.log(`\n=== ${tables.rows.length} ta public jadvallar ===`);

const counts = [];
for (const t of tables.rows.map(r => r.table_name)) {
  const { rows } = await stack.query(`select count(*)::int as n from public."${t}"`);
  if (rows[0].n > 0) counts.push([t, rows[0].n]);
}
for (const [t, n] of counts) console.log(String(n).padStart(6), t);
console.log(`Ma‘lumotli jadvallar: ${counts.length}`);

const orphan = await stack.query(`
  select 'career_skills' t, count(*)::int n from public.career_skills s
    where not exists (select 1 from public.careers c where c.id=s.career_id)
  union all select 'career_subjects', count(*)::int from public.career_subjects s
    where not exists (select 1 from public.careers c where c.id=s.career_id)
  union all select 'career_universities', count(*)::int from public.career_universities cu
    where not exists (select 1 from public.careers c where c.id=cu.career_id)
  union all select 'university_programs', count(*)::int from public.university_programs p
    where not exists (select 1 from public.universities u where u.id=p.university_id)
  union all select 'university_subjects', count(*)::int from public.university_subjects s
    where not exists (select 1 from public.universities u where u.id=s.university_id)
  union all select 'assessment_options', count(*)::int from public.assessment_options o
    where not exists (select 1 from public.assessment_questions q where q.id=o.question_id)
  order by 1
`);
console.log("\n=== tashqi kalit yetimlari / bo‘sh majburiy maydonlar ===");
for (const r of orphan.rows) console.log(r.n === 0 ? '  OK  ' : '  XATO', r.t, r.n);

const verify = await stack.query(`
  select 'universities' t, coalesce(verification_status,'-') s, count(*)::int n
    from public.universities group by 2
  union all select 'careers', coalesce(verification_status,'-'), count(*)::int
    from public.careers group by 2
  union all select 'university_programs', coalesce(verification_status,'-'), count(*)::int
    from public.university_programs group by 2
  order by 1,2
`);
console.log('\n=== tasdiqlash holati ===');
for (const r of verify.rows) console.log('  ', r.t, r.s, r.n);

const sources = await stack.query(`
  select count(*)::int as total,
         count(*) filter (where source_url is null) as without_source_url,
         count(*) filter (where established is not null) as with_established,
         count(*) filter (where website is not null) as with_website,
         count(*) filter (where tuition_min is not null) as with_tuition
  from public.universities
`);
console.log('\n=== universitetlar manba/maydon statistikasi ===');
console.log('  ', JSON.stringify(sources.rows[0]));

const dup = await stack.query(`
  select name, count(*)::int n from public.universities group by name having count(*) > 1 order by n desc
`);
console.log("\n=== nom bo'yicha takrorlar ===");
console.log('  ', dup.rows.length ? JSON.stringify(dup.rows) : 'yok');

rmSync(dir, { recursive: true, force: true });
console.log('\nOK: seed tekshiruvi tugadi (vaqtinchalik papka oʻchirildi)');
