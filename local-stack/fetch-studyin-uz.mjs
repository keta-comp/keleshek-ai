import { existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * studyin-uzbekistan.uz — O'qish uchun hozirlash milliy portali (e-edu.uz)
 * ochi API'si. «Universitetlar» ro'yxati va ularning ta'lim dasturlari
 * (grant/kontrakt narxi, o'qish muddati, til, daraja) shu yerdan olinadi.
 *
 * Locale so'rovda `lang=uz` bilan beriladi: javob uzbekcha nomlarga aylanadi.
 * Eski variantdagi imlo (Özbekiston, Şarda) saqlanib qolgan — o'zgartirilmaydi,
 * xom matn `local-stack/.studyin-*.json` ga yoziladi va tozalash alohida
 * skriptda (`match-studyin-unis.mjs`) qilinadi.
 */
const ROOT = resolve(fileURLToPath(import.meta.url), '../..');
const BASE = 'https://studyin-uzbekistan.uz/api/v1';
const HEADERS = {
  accept: 'application/json',
  'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/150.0 Safari/537.36',
  referer: 'https://studyin-uzbekistan.uz/uz/',
};

const UNIS_CACHE = resolve(ROOT, 'local-stack/.studyin-universities.json');
const PROGRAMS_CACHE = resolve(ROOT, 'local-stack/.studyin-programs.json');

async function get(url) {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

/**
 * `university/universities/` sahifalani `page=` bilan, `universities/programs/`
 * esa `offset=` bilan beradi — `next` havolalaridan kuzatilgan. Ikkalasi ham
 * limit=500 da to'liq keladi.
 */
async function paginate(url, label, by) {
  const sep = url.includes('?') ? '&' : '?';
  const total = Number((await get(`${url}${sep}limit=1&${by}=1&lang=uz`)).count ?? 0);
  const out = [];
  for (let step = 1; out.length < total; step += 1) {
    const key = by === 'offset' ? out.length : step;
    const page = await get(`${url}${sep}limit=500&${by}=${key}&lang=uz`);
    const rows = page.results ?? [];
    const before = out.length;
    out.push(...rows);
    console.log(`  ${label}: ${out.length}/${total}`);
    // Server sahifalani hisobga olmasa cheksiz aylanib qolmasligi uchun.
    if (out.length === before) break;
  }
  return out;
}

const universities = await paginate(`${BASE}/university/universities/`, 'OTM', 'page');
writeFileSync(resolve(ROOT, 'local-stack/.studyin-universities.json'), JSON.stringify(universities));
console.log('OTM yozuvlari:', universities.length);

if (existsSync(PROGRAMS_CACHE) && !process.argv.includes('--force')) {
  console.log('dasturlar keshi ishlatildi (--force bilan qayta yuklanadi):', PROGRAMS_CACHE);
} else {
  const programs = await paginate(`${BASE}/universities/programs/`, 'dasturlar', 'offset');
  writeFileSync(PROGRAMS_CACHE, JSON.stringify(programs));
  console.log('dastur yozuvlari:', programs.length);
}
