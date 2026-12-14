import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * studyin-uzbekistan.uz cache'ini (fetch-studyin-uz.mjs) import-programs.mjs
 * kutadigan staging JSON'ga aylantiradi — faqat bakalavr qatorlari.
 *
 * Nom manbai: `direction_code` bizning milliy tasnifida (studyDirections.ts)
 * bo'lsa — tasnifdagi rasmiy uzbekcha nom; bo'lmasa portaldagi `title`.
 * Portalning «uz» lokali turkiy imlo aralash yozilgan (Ş, ç, ğ, ı) — ORD_TO_UZ
 * shu imloni bazadagi yozuvga (apostrof U+0027) keltiradi, so'zni o'zgartirmaydi.
 *
 * Bir yo'nalish turli o'qish shakllarida (kunduzgi/sirtqi/kechki) bir necha
 * marta keladi; ular bitta qatorga yig'iladi: narx oralig'i, tillar birlashmasi,
 * `has_grant` — hech bo'lmasa bittasida grant joyi borligi.
 */
const ROOT = resolve(fileURLToPath(import.meta.url), '../..');
const MATCHES = JSON.parse(readFileSync(resolve(ROOT, 'local-stack/tmp-studyin-matches.json'), 'utf8'));
const PROGRAMS = JSON.parse(readFileSync(resolve(ROOT, 'local-stack/.studyin-programs.json'), 'utf8'));
const TARGETS = JSON.parse(readFileSync(resolve(ROOT, 'local-stack/tmp-no-programs-unis.json'), 'utf8'));
const OUT = resolve(ROOT, 'local-stack/tmp-programs-studyin.json');

const catalog = new Map();
for (const m of readFileSync(resolve(ROOT, 'src/data/studyDirections.ts'), 'utf8').matchAll(/row\('(\d{8})',\s*'([^']*)'/g)) {
  catalog.set(m[1], m[2]);
}

const ORD_TO_UZ = [
  [/[Şʃ]/g, 'Sh'], [/[ş]/g, 'sh'],
  [/[Ç]/g, 'Ch'], [/[ç]/g, 'ch'],
  [/[Ğ]/g, 'G'], [/[ğ]/g, 'g'],
  [/[ı]/g, 'i'], [/[İ]/g, 'I'],
  [/[Öö]/g, m => (m === 'Ö' ? 'O' : 'o')],
  [/[Üü]/g, m => (m === 'Ü' ? 'U' : 'u')],
  [/[ÁáÂâ]/g, m => (m === 'Á' || m === 'Â' ? 'A' : 'a')],
  [/[ÉéÈèÊê]/g, m => (/[EÉÈÊ]/.test(m) ? 'E' : 'e')],
  [/[ÓóÔô]/g, m => (/[OÓÔ]/.test(m) ? 'O' : 'o')],
  [/[ÚúÛû]/g, m => (/[UÚÛ]/.test(m) ? 'U' : 'u')],
  [/[Ñń]/g, m => (m === 'Ñ' ? 'N' : 'n')],
  [/[’‘`´ʻʼ‛]/g, "'"],
  // Portaldagi ba'zi qatorlar kirillcha aralash yozilgan («АТ-servis», «aхborot»,
  // «Rus tili»). Faqat mos tovushli harflar almashtiriladi — so'z o'zgarmaydi.
  [ /К/g, 'K'], [/к/g, 'k'], [/А/g, 'A'], [/а/g, 'a'], [/Е/g, 'E'], [/е/g, 'e'],
  [ /О/g, 'O'], [/о/g, 'o'], [/Н/g, 'N'], [/н/g, 'n'], [/Р/g, 'R'], [/р/g, 'r'],
  [ /С/g, 'S'], [/с/g, 's'], [/М/g, 'M'], [/м/g, 'm'], [/Т/g, 'T'], [/т/g, 't'],
  [ /В/g, 'V'], [/в/g, 'v'], [/У/g, 'U'], [/у/g, 'u'], [/Х/g, 'X'], [/х/g, 'x'],
];

function toUz(value) {
  let s = String(value ?? '');
  for (const [re, to] of ORD_TO_UZ) s = s.replace(re, to);
  return s.replace(/\s+/g, ' ').replace(/[.,;:\s]+$/, '').trim();
}

/**
 * Portaldagi «uz» lokali tutuq belgisini tushirib qoldiradi («oqitish»,
 * «ozbek», «suniiy», «boyicha»). Faqat portaldan olingan nomlarga tatbiq
 * etiladi; «injiniring»ga tegilmaydi — milliy tasnifda ham shu atama
 * (60610400 «Dasturiy injiniring»), ya'ni u xato emas. Ma'no o'zgarmaydi.
 */
const SPELL = [
  [/\boqitish\b/gi, "o'qitish"],
  [/\boqituvchi/gi, "o'qituvchi"],
  [/\bozbek\b/gi, "o'zbek"],
  [/\bboyicha\b/gi, "bo'yicha"],
  [/\bboshlangich\b/gi, "boshlang'ich"],
  [/\bsuniiy\b/gi, "sun'iy"],
  [/\bintelekt\b/gi, 'intellekt'],
];

function fixSpelling(value) {
  let s = String(value ?? '');
  for (const [re, to] of SPELL) {
    s = s.replace(re, m => (m.charAt(0) === m.charAt(0).toUpperCase() ? to.charAt(0).toUpperCase() + to.slice(1) : to));
  }
  // Texnik yozuv xatolari: «(BSIT)Axborot…», «Iqtisodiyot(tarmoqlar…».
  s = s.replace(/^\([A-Za-z]{2,6}\)\s*/, '').replace(/([A-Za-z])\(/g, '$1 (');
  return s.replace(/\s+/g, ' ').trim();
}

/** "4 yil", "4,5 yil", "2.5 yil" → butun son yoki null (ixtiyoriy hisob yo'q). */
function durationOf(name) {
  const m = String(name ?? '').match(/(\d+(?:[.,]\d+)?)/);
  if (!m) return null;
  const n = Number(m[1].replace(',', '.'));
  return Number.isInteger(n) && n >= 1 && n <= 8 ? n : null;
}

const LANG_NAME = { uz: "o'zbek", ru: 'rus', en: 'ingliz', fr: 'frantsuz', de: 'nemis', tr: 'turk', kz: 'qozoq', tk: 'turkman', ko: 'koreys', jp: 'yapon', zh: 'xitoy', ar: 'arab', es: 'ispan', qr: 'qoraqalpoq' };

const byUni = new Map();
for (const p of PROGRAMS) {
  if (p.degree?.name !== 'Bakalavr') continue;
  const id = p.university?.id;
  if (!id) continue;
  if (!byUni.has(id)) byUni.set(id, []);
  byUni.get(id).push(p);
}

const sources = [];
const notes = new Set();
const dropped = new Set();
let foreignTitles = 0;
let fromCatalog = 0;

for (const m of MATCHES.accepted) {
  const target = TARGETS.find(t => t.id === m.our_id);
  if (!target) {
    notes.add(`Bizning bazada yo'q: ${m.our_name}`);
    continue;
  }
  const rows = byUni.get(m.portal_id) ?? [];
  if (!rows.length) {
    sources.push({
      university_id: m.our_id,
      university: m.our_name,
      source_url: `https://studyin-uzbekistan.uz/uz/universities/${m.portal_id}`,
      source_note: 'portalda bakalavr dasturi yo\'q',
      status: 'no_public_list',
      programs: [],
    });
    continue;
  }
  const merged = new Map();
  for (const p of rows) {
    const code = /^\d{8}$/.test(String(p.direction?.direction_code ?? '')) ? p.direction.direction_code : null;
    const coded = code && catalog.has(code);
    let name;
    if (coded) { name = catalog.get(code); fromCatalog++; } else {
      name = toUz(p.title ?? p.direction?.name ?? '');
      // Rus federatsiyasi tasnifi keltirilgan qatorlar bor: «44.03.03 — Maxsus
      // ta'lim. Logopediya». Chet el kodi bizning `direction_code`mayiz bilan
      // chalg'itadi — prefiks olinadi, nomning o'zi o'zgarmaydi.
      name = name.replace(/^\d{2}(?:\.\d{2})+\s*[—–-]\s*/, '').trim();
      name = fixSpelling(name);
      // Almashtirishdan keyin ham kirill/qo'shimcha belgi qolsa — nom shunday
      // holicha qoladi va HISOBOTGA chiqadi (ko'z bilan tuzatiladi).
      const odd = name.match(/[Ѐ-ӿ]/g);
      if (odd) { dropped.add(`${m.our_name}: nom aralash yozilgan [${[...new Set(odd)].join('')}] — "${name}"`); continue; }
      if (/[^A-Za-z0-9 '().,:/+-]/.test(name)) notes.add(`${m.our_name}: g'alati belgi — "${name}"`);
      if (/[yı][yь]|gc|hsc|iyonov|ovich|mejdunar|issledovan|obrazovan/i.test(name)) foreignTitles++;
    }
    if (!name) continue;
    const slot = merged.get(name.toLowerCase()) ?? { name, code: coded ? code : null, prices: [], langs: new Set(), durations: new Set(), grant: false };
    if (p.price) slot.prices.push(Number(p.price));
    for (const l of p.langs ?? []) if (LANG_NAME[l.code]) slot.langs.add(LANG_NAME[l.code]);
    const dur = durationOf(p.duration_type?.name);
    if (dur) slot.durations.add(dur);
    if (p.free_training_available) slot.grant = true;
    merged.set(name.toLowerCase(), slot);
  }
  sources.push({
    fetched_at: '2026-12-15',
    university_id: m.our_id,
    university: m.our_name,
    source_url: `https://studyin-uzbekistan.uz/uz/universities/${m.portal_id}`,
    source_note: `studyin-uzbekistan.uz, ${m.method}`,
    status: 'found',
    programs: [...merged.values()].map(s => {
      const prices = s.prices.slice().sort((a, b) => a - b);
      const durs = [...s.durations];
      return {
        name: s.name,
        code: s.code,
        duration: durs.length === 1 ? durs[0] : null,
        tuition_min: prices.length ? prices[0] : null,
        tuition_max: prices.length ? prices[prices.length - 1] : null,
        language: s.langs.size ? [...s.langs].join(' / ') : null,
        grant: s.grant,
      };
    }),
  });
}

sources.forEach(s => { delete s.fetched_at; });
writeFileSync(OUT, JSON.stringify({ fetched_at: '2026-12-15', sources }, null, 1));

const withPrograms = sources.filter(s => s.status === 'found');
console.log('bog\'langan OTM:', MATCHES.accepted.length, '| dastur yoziladigan:', withPrograms.length);
console.log('jami bakalavr qatorlari:', withPrograms.reduce((n, s) => n + s.programs.length, 0));
console.log('nomi tasnifdan olingan:', fromCatalog, '| lotin/ruslashgan nom qatori:', foreignTitles);
console.log('eslatmalar:', notes.size, '| tashlab yuborilgan nomlar:', dropped.size);
for (const n of notes) console.log('  note —', n);
for (const d of dropped) console.log('  DROP —', d);
console.log('yozildi:', OUT);
