/**
 * Vazirlik reyestridagi (data.egov.uz, 1-005-0028) real universitetlar
 * to'plamini lokal bazaga kiritadi.
 *
 * Ishga tushirish: node local-stack/import-universities.mjs [--file <path>]
 *
 * Uydirma ma'lumot kiritilmaydi: reyestrda bo'sh bo'lgan maydonlar
 * (mulkchilik shakli, tashkil etilgan yil, sayt, talab summasi) NULL qoladi.
 * Buning uchun `universities.type` ustuni NULL ga ruxsat beradi
 * (20261210160000_university_type_nullable.sql).
 *
 * Takror ishlatish mumkin: slug bo'yicha yangilanadi, mavjud (statik seeddan
 * kelgan) boy maydonlar o'chirilmaydi — faqat kelgan qiymat bilan to'ldiriladi.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { openStack } from './db.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const argFile = process.argv.findIndex(a => a === '--file');
const FILE = argFile >= 0 ? resolve(process.argv[argFile + 1]) : join(HERE, 'seed', 'universities.json');

const TYPE_MAP = { state: 'davlat', private: 'xususiy', foreign: 'xorijiy' };

/** Reyestr slugini o'qiladigan nomga aylantiradi ("toshkent_viloyati" → "Toshkent viloyati"). */
function regionLabel(slug) {
  if (!slug) return null;
  const words = String(slug).replace(/_/g, ' ').trim().split(/\s+/);
  return words.map(w => (w === 'viloyati' ? 'viloyati' : w[0].toUpperCase() + w.slice(1))).join(' ');
}

function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/['’`ʼ´]/g, '')
    .replace(/["«»().,]/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

const q = v => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`);

const data = JSON.parse(readFileSync(FILE, 'utf8'));
const institutions = data.institutions ?? [];
if (!institutions.length) throw new Error(`Faylda institutlar yo'q: ${FILE}`);

const stack = await openStack();
const registryUrl = (data.sources?.[0] ?? institutions[0].sourceUrls?.[0] ?? '').split(' ')[0];

let inserted = 0;
let updated = 0;
let programs = 0;

for (const item of institutions) {
  const slug = slugify(item.name);
  const region = regionLabel(item.region);
  const city = item.city || (region && !region.toLowerCase().includes('viloyat') ? region : null);
  const type = TYPE_MAP[item.type] ?? null;
  const website = item.website ?? null;
  const established = Number.isInteger(item.founded) ? item.founded : null;
  const sourceUrl = item.sourceUrls?.[0] ?? registryUrl ?? null;

  const before = await stack.query('select id from public.universities where slug = $1', [slug]);
  const existingId = before.rows[0]?.id ?? null;

  const result = await stack.query(
    `insert into public.universities (
       slug, name, city, region, type, website, established, description,
       verification_status, source_url, last_verified_at, is_active
     ) values (
       ${q(slug)}, ${q(item.name)}, ${q(city)}, ${q(region)}, ${q(type)}, ${q(website)},
       ${established ?? 'null'}, ${q(item.notes ?? null)}, 'unverified', ${q(sourceUrl)},
       ${item.notes ? 'now()' : 'null'}, true
     )
     on conflict (slug) do update set
       name = excluded.name,
       city = coalesce(universities.city, excluded.city),
       region = coalesce(universities.region, excluded.region),
       -- Reyestrda shakl bo'sh bo'lsa, oldin yozilgan qiymatni saqlab qolamiz;
       -- lekin "davlat" deb uydirmaymiz.
       type = coalesce(universities.type, excluded.type),
       website = coalesce(universities.website, excluded.website),
       established = coalesce(universities.established, excluded.established),
       description = coalesce(nullif(universities.description, ''), excluded.description),
       source_url = coalesce(universities.source_url, excluded.source_url),
       updated_at = now()
     returning id`,
    []
  );
  const id = result.rows[0].id;
  if (existingId) updated++;
  else inserted++;

  // Manba dataset (4-007-0006) faqat bakalavriat yo'nalishlarini beradi —
  // shuning uchun har bir yo'nalish faqat bakalavr sifatida yoziladi.
  // Universitetning magistr darajasi borligi u bir yo'nalishda magistratura
  // ham borligini isbotlamaydi; uydirma bo'lmasligi uchun takrorlanmaydi.
  for (const spec of item.specializations ?? []) {
    const r = await stack.query(
      `insert into public.university_programs (
         university_id, name, degree_level, verification_status, source_url
       ) values ($1, $2, 'bakalavr', 'unverified', $3)
       on conflict (university_id, name, degree_level) do nothing`,
      [id, spec, sourceUrl]
    );
    programs += r.affectedRows ?? 0;
  }
}

// Manbaisiz qolgan qatorlar (statik seeddan ko'chmagan) — admin panelida
// "ko'rib chiqilsin" deb chiqadi. Bunday qatorga hech qanday raqam ishonilmaydi.
const flagged = await stack.query(
  `update public.universities set verification_status = 'needs_review', updated_at = now()
    where source_url is null and verification_status = 'unverified'`
);

const total = await stack.query('select count(*)::int as n from public.universities');
const withPrograms = await stack.query(
  'select count(distinct university_id)::int as n from public.university_programs'
);
const nullType = await stack.query('select count(*)::int as n from public.universities where type is null');

console.log(
  [
    `Reyestr fayli: ${FILE}`,
    `  yangi qator: ${inserted}, yangilandi: ${updated}`,
    `  yo'nalish qo'shildi: ${programs}`,
    `  manbasiz → needs_review: ${flagged.affectedRows ?? 0}`,
    `  jami universitet: ${total.rows[0].n}`,
    `  yo'nalishi bor: ${withPrograms.rows[0].n}`,
    `  mulkchilik shakli noma'lum: ${nullType.rows[0].n}`,
  ].join('\n')
);

await stack.close();
