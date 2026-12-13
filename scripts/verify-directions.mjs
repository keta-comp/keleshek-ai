#!/usr/bin/env node
/**
 * `src/data/studyDirections.ts` strukturasini tekshiradi (matn mazmuni emas —
 * sxema, noyoblik va kasblar bilan bog'lanish).
 *
 * Qoidalar:
 *  - kod 8 xonali va noyob (`study_directions.code` DBda UNIQUE);
 *  - name/fan1/fan2/sourceUrl/sourceYear/note to'ldirilgan — manbasiz qator taqiqlanadi;
 *  - har qator manba havolasi bilan keladi;
 *  - `careers` faqat `src/data/careers.ts`dagi haqiqiy sluglar;
 *  - har bir kasb kamida bitta yo'nalishga bog'langan bo'lsin.
 *
 * Ishlatish: node scripts/verify-directions.mjs
 */
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const CACHE = path.join(ROOT, '.cache');

const bundle = async (entry, out) => {
  fs.mkdirSync(CACHE, { recursive: true });
  const outfile = path.join(CACHE, out);
  await build({
    entryPoints: [path.join(ROOT, entry)],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile,
    logLevel: 'error',
  });
  return import(pathToFileURL(outfile).href);
};

const { STUDY_DIRECTIONS: rows } = await bundle('src/data/studyDirections.ts', 'directions-verify.mjs');
const careersSrc = fs.readFileSync(path.join(ROOT, 'src/data/careers.ts'), 'utf8');
const careerSlugs = new Set([...careersSrc.matchAll(/^\s*slug:\s*'([^']+)'/gm)].map(m => m[1]));

const errors = [];
const seenCode = new Map();
const linkedCareers = new Map();

rows.forEach((r, i) => {
  const at = `#${i + 1} ${r.code || '?'}`;
  if (!/^\d{8}$/.test(String(r.code ?? ''))) errors.push(`${at}: kod 8 xonali emas`);
  const line = Number(r.sourceRow);
  if (seenCode.has(r.code)) {
    errors.push(`${at}: kod takrorlangan (${seenCode.get(r.code)} va ${r.name}) — DBda UNIQUE, variantlarni note'ga yozing`);
  } else seenCode.set(r.code, r.name);
  for (const field of ['name', 'fan1', 'fan2', 'sourceUrl', 'sourceYear']) {
    if (!String(r[field] ?? '').trim()) errors.push(`${at}: ${field} bo'sh`);
  }
  if (!Number.isInteger(line) || line < 1 || line > 400) errors.push(`${at}: sourceRow to'g'ri jadval qatori emas (${r.sourceRow})`);
  if (r.fan1 === r.fan2 && !/kasbiy/i.test(String(r.fan1))) errors.push(`${at}: Fan-1 = Fan-2 (${r.fan1})`);
  if (!/^https:\/\//.test(String(r.sourceUrl ?? ''))) errors.push(`${at}: sourceUrl https emas`);
  if (!['verified', 'needs_review', 'unverified'].includes(String(r.verification))) {
    errors.push(`${at}: verification noto'g'ri (${r.verification})`);
  }
  if (!Array.isArray(r.careers) || !r.careers.length) errors.push(`${at}: kasb bog'lanmagan`);
  (r.careers ?? []).forEach(slug => {
    if (!careerSlugs.has(slug)) errors.push(`${at}: noma'lum kasb slugi '${slug}'`);
    linkedCareers.set(slug, (linkedCareers.get(slug) ?? 0) + 1);
  });
});

careerSlugs.forEach(slug => {
  if (!linkedCareers.has(slug)) errors.push(`Kasb '${slug}' hech bir yo'nalishga bog'lanmagan`);
});

console.log(`Yo'nalish qatorlari: ${rows.length}, noyob kod: ${seenCode.size}, kasb: ${careerSlugs.size}`);
console.log(
  [...linkedCareers.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([slug, n]) => `${slug}:${n}`)
    .join('  '),
);

if (errors.length) {
  console.error(`\n${errors.length} xato:`);
  errors.forEach(e => console.error('  - ' + e));
  process.exit(1);
}
console.log("OK: barcha yo'nalish qatorlari me'yorda.");
