/**
 * Dump'dagi (4-007-0006) noyiv OTM nomlarini bazamizdagi 217 ta bilan
 * solishtiradi: dump'da bor, bizda yo'q yozuvlarni chiqaradi.
 */
import { readFileSync } from 'node:fs';

const dataset = JSON.parse(readFileSync('local-stack/.egov-dataset-cache.json', 'utf8'));
const ours = JSON.parse(readFileSync('local-stack/.egov-universities-cache.json', 'utf8'));

function norm(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[‘’ʼʻ`']/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const dumpNames = new Map();
for (const row of dataset) {
  const key = norm(row.otm);
  if (!key) continue;
  dumpNames.set(key, (dumpNames.get(key) ?? 0) + 1);
}
console.log(`dump'dagi noyiv OTM: ${dumpNames.size}`);

const ourNames = new Map(ours.map(u => [norm(u.name), u]));
const ourSlugs = new Set(ours.map(u => norm(u.name)));

function tokenSet(value) {
  return new Set(norm(value).split(' ').filter(w => w.length > 3));
}

const missing = [];
for (const [key, count] of dumpNames) {
  if (ourSlugs.has(key)) continue;
  // Nomlar bir xil bo'lmasligi mumkin: «Toshkent ... universiteti» vs qisqa shakl.
  const a = tokenSet(key);
  const matched = ours.some(u => {
    const b = tokenSet(u.name);
    let shared = 0;
    for (const w of a) if (b.has(w)) shared++;
    return shared >= Math.min(3, a.size - 1) && a.size >= 3;
  });
  if (!matched) missing.push({ name: key, rows: count });
}

missing.sort((x, y) => y.rows - x.rows);
console.log(`\nbazamizda mosi topilmagan OTMlar: ${missing.length}`);
for (const m of missing) console.log(`  ${String(m.rows).padStart(4)} qator  ${m.name}`);
