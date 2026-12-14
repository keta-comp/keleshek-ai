import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * studyin-uzbekistan.uz portali (local-stack/.studyin-*.json) dagi OTMlarni
 * bizning bazadagi 114 ta «yo'nalishlari bo'lmagan» universitetga bog'laydi.
 *
 * Bog'lash faqat ISHONCHLI holatda avtomatik:
 *   domain  — ikkala tomondagi sayt domeni bir xil;
 *   name    — normalizatsiyadan keyin nomlar bir xil;
 *   alias   — pastdagi qo'lda tekshirilgan ro'yxat.
 * «Kamroq» mosliklar (token kesishuvi) faqat HISOBOTGA chiqadi — ularni
 * ko'z bilan tekshirmasdan qabul qilish boshqa OTMga yo'nalish yozish
 * degani (generate-egov-programs-sql.mjs dagi ALIAS_PAIRS qoidasi).
 *
 * Portaldagi «uz» lokali turkiy imloda yozilgan (Özbekiston, Şarda, şahri) —
 * FOLD shu farqni tekislaydi, matnni o'zgartirmaydi.
 */
const ROOT = resolve(fileURLToPath(import.meta.url), '../..');
const TARGETS = JSON.parse(readFileSync(resolve(ROOT, 'local-stack/tmp-no-programs-unis.json'), 'utf8'));
const PORTAL_UNIS = JSON.parse(readFileSync(resolve(ROOT, 'local-stack/.studyin-universities.json'), 'utf8'));
const PORTAL_PROGRAMS = JSON.parse(readFileSync(resolve(ROOT, 'local-stack/.studyin-programs.json'), 'utf8'));
const OUT = resolve(ROOT, 'local-stack/tmp-studyin-matches.json');

const FOLD_MAP = [
  [/[ʻʼ’‘`´ˈ']/g, ''],
  [/[əәáàâ]/g, 'a'],
  [/[ǵğ]/g, 'g'],
  [/[ı]/g, 'i'],
  [/[ń]/g, 'n'],
  [/[şʃ]/g, 'sh'],
  [/[çʧ]/g, 'ch'],
  [/[žžʒ]/g, 'z'],
  [/[w]/g, 'v'],
  [/[ö]/g, 'o'],
  [/[ü]/g, 'u'],
  [/[óòô]/g, 'o'],
  [/[úùû]/g, 'u'],
  [/[éèê]/g, 'e'],
];

function fold(value) {
  let s = String(value ?? '').toLowerCase();
  for (const [re, to] of FOLD_MAP) s = s.replace(re, to);
  return s.replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Nomni «yadro»ga keltiradi: byurokratik/qandayli so'zlar tashlanadi. */
const STOP = new Set([
  'va', 'the', 'of', 'and', 'oliy', 'talim', 'muassasasi', 'muassasasining', 'nomidagi',
  'shahridagi', 'shahar', 'shahri', 'viloyati', 'viloyat', 'viloyatidagi', 'respublikasi',
  'respublika', 'davlat', 'davlati', 'universiteti', 'universitet', 'university', 'universitas',
  'instituti', 'institut', 'institute', 'akademiyasi', 'akademiya', 'academy',
  'filiali', 'filial', 'college', 'maktab', 'maktabi', 'texnologiyalari', 'texnologiya',
]);

function tokens(name) {
  return fold(name).split(' ').filter(t => t.length > 1 && !STOP.has(t));
}

function jaccard(a, b) {
  const A = new Set(a), B = new Set(b);
  if (!A.size || !B.size) return 0;
  let hit = 0;
  for (const t of A) if (B.has(t)) hit++;
  return hit / (A.size + B.size - hit);
}

/**
 * «Yadro mosligi»: ikkala nomdan ham tushib qolgan so'zlar bir xil bo'lsa 1
 * beradi — bizning nomlar qavs ichida qo'shimcha nom yoki rasmiy to'liq shaklni
 * oladi, portalda esa qisqa shakl turadi (va aksincha).
 */
function core(a, b) {
  const A = new Set(a), B = new Set(b);
  if (A.size < 2 || B.size < 2) return 0;
  const [small, big] = A.size <= B.size ? [A, B] : [B, A];
  for (const t of small) if (!big.has(t)) return 0;
  return 1;
}

/**
 * Nomdagi «turmush» so'zi: institut/universitet/akademiya. Ikkalasi ham
 * TO'G'RI moslikda bir xil bo'lishi kerak — «Toshkent menejment va iqtisodiyot
 * instituti» ni «Toshkent davlat iqtisodiyot universiteti» deb olish boshqa
 * OTMni tanlash demak.
 */
function kindOf(folded) {
  if (/(^| )(akademiya)( |$)/.test(folded)) return 'akademiya';
  if (/(^| )(universitet|university)( |$)/.test(folded)) return 'universitet';
  if (/(^| )(institut|institute|college|maktab)( |$)/.test(folded)) return 'institut';
  return 'boshqa';
}

function domain(url) {
  const m = String(url ?? '').match(/^https?:\/\/(?:www\.)?([^/]+)/i);
  return m ? m[1].toLowerCase() : '';
}

const bakCount = new Map();
for (const p of PORTAL_PROGRAMS) {
  if (p.degree?.name !== 'Bakalavr') continue;
  const id = p.university?.id;
  if (id) bakCount.set(id, (bakCount.get(id) ?? 0) + 1);
}

/**
 * Qo'lda tekshirilgan bog'lanishlar (bizning slug → portal id). Har biri
 * portal sahifasidagi sayt domenimiz yoki rasmiy nomning qayta nomlangan/ixcham
 * shakli bilan asoslangan:
 *   varsovia.uz — sahifada t.me/CollegiumHumanumRu havolasi (Collegium Humanium
 *     Andijon filiali qayta nomlangan);
 *   rnu.uz — Latviya OTM, «Information Systems» yo'nalishi, Farg'ona filiali;
 *   usat.uz — «Fan va texnologiyalar universiteti»;
 *   tiu.uz — Tashkent International University (TIUE — butunlay alohida OTM);
 *   234 muctr.uz — Mendeleev nomidagi Rossiya kimyo-texnologiya universiteti
 *     Toshkent filiali (portalda «Toşkent kimyo-texnologiya instituti» 46 id bilan
 *     boshqa OTM sifatida turadi).
 * «core/token» mosligi o'zi yetarli emas — ular review ro'yxatida qoladi.
 */
const HAND = {
  'acharya-university': 308,
  'buxoro-innovatsion-talim-va-tibbiyot-instituti': 144,
  'buxoro-xalqaro-universiteti-buxoro-psixologiya-va-xorijiy-tillar-instituti': 143,
  'collegium-humanium-varshava-menejment-universiteti-andijon-filiali': 290,
  'd-i-mendeleev-nomidagi-rossiya-kimyo-texnologiya-universiteti-federal-davlat-byudjeti-oliy-talim-muassasasining-toshkent': 234,
  'emu-universiteti': 276,
  'fargona-shahridagi-koreya-xalqaro-universiteti': 284,
  'farmatsevtika-texnik-universiteti': 243,
  'impuls-bsr': 159,
  'international-school-of-finance-and-technology': 309,
  'iqtisodiyot-va-texnologiyalar-universitetining-toshkent-shahridagi-filiali': 303,
  'latviyaning-axborot-tizimlari-menejmenti-oliy-maktabining-fargona-shahridagi-filiali': 219,
  'millat-umidi-universiteti-cambridge-international-universiteti': 181,
  'navoiy-innovatsiyalar-instituti': 295,
  'osiyo-texnologiyalar-universiteti-qarshi-innovatsion-talim-universiteti': 286,
  'oxus-university': 300,
  'sambhram-universiteti': 298,
  'tashkent-international-university-xalqaro-universiteti': 312,
  'toshtech-texnika-universiteti': 317,
  'toshkent-ijtimoiy-innovatsiya-universiteti-capital-school': 187,
  'toshkent-iqtisodiyot-va-pedagogika-instituti': 277,
  'toshkent-kimyo-xalqaro-universiteti-toshkent-shahridagi-yodju-texnika-instituti': 172,
  'toshkent-shahridagi-britaniya-menejment-universiteti': 262,
  'toshkent-shahridagi-inxa-universiteti': 226,
  'toshkent-shahridagi-italiyaning-piza-universiteti-filiali': 239,
  'toshkent-shahridagi-singapur-menejmentni-rivojlantirish-instituti': 297,
  'tmc-instituti': 278,
  'turan-international-university': 264,
  'university-of-innovation-technologies-nukus-innovatsion-instituti': 259,
  'university-of-science-and-technologies': 195,
  'xalqaro-innovatsion-universitet-effect-edu': 268,
  'zarmed-universiteti-turon-zarmed-universiteti': 245,
  'qoqon-universiteti': 166,
  'abu-rayhon-beruniy-universiteti': 304,
  'urganch-innovatsion-university': 301,
  'm-auezov-nomidagi-janubiy-qozogiston-universitetining-chirchiq-shahridagi-filiali': 285,
  'rossiya-federatsiyasi-tashqi-ishlar-vazirligining-moskva-davlat-xalqaro-munosabatlar-instituti-universiteti-federal-davl': 293,
  'a-i-gersen-nomidagi-rossiya-davlat-pedagogika-universiteti-federal-davlat-byudjeti-oliy-talim-muassasasining-toshkent-fi': 316,
  'i-m-gubkin-nomidagi-rossiya-davlat-neft-va-gaz-universiteti-toshkent-shahridagi-filiali': 220,
  'federal-davlat-avtonom-oliy-talim-muassasasi-milliy-texnologik-tadqiqotlar-universiteti-misis-ning-olmaliq-shahridagi-fi': 266,
  'astraxan-davlat-universitetining-toshkent-viloyatidagi-filiali': 217,
  'mei-milliy-tadqiqot-universiteti-federal-davlat-byudjeti-oliy-talim-muassasasining-toshkent-filiali': 233,
  'mmfi-milliy-tadqiqot-yadro-universiteti-federal-davlat-avtonom-oliy-talim-muassasasining-toshkent-shahridagi-filiali': 228,
  'sankt-peterburg-davlat-universiteti-federal-davlat-byudjeti-oliy-talim-muassasasi-toshkent-shahridagi-filiali': 261,
  'toshkent-shahridagi-vebster-universitetining-talim-dasturlarini-amalga-oshirish-markazi': 232,
  'central-asian-university-akfa-universiteti': 174,
  'toshkent-xalqaro-vestminster-universiteti': 224,
};

/** Portalda umuman topilmagan OTMlar — bularga biror narsa yozilmaydi. */
const NO_MATCH = new Set([
  'toshkent-davlat-iqtisodiyot-universiteti-samarqand-filiali',
  'n-i-pirogov-nomidagi-rossiya-milliy-tadqiqot-tibbiyot-universitetining-toshkent-shahridagi-filiali',
  'ijtimoiy-va-siyosiy-fanlar-instituti',
  'mehnat-va-ijtimoiy-munosabatlar-akademiyasi',
  'toshkent-shahridagi-s-a-gerasimov-nomidagi-butunrossiya-davlat-kinematografiya-instituti-federal-davlat-byudjeti-oliy-ta',
  'samarqand-davlat-arxitektura-qurilish-universiteti',
  'university-of-management-and-future-technologies',
]);

const accepted = [];
const review = [];
const missed = [];
const handUsed = new Map();

for (const ours of TARGETS) {
  const ourTok = tokens(ours.name);
  const ourFold = fold(ours.name);
  const ourKind = kindOf(ourFold);
  const scored = PORTAL_UNIS.map(u => {
    const dom = domain(u.website);
    const other = tokens(u.name);
    if (dom && ours.website && domain(ours.website) === dom) return { u, method: 'domain', score: 1, kind: true, delta: Math.abs(other.length - ourTok.length) };
    if (fold(u.name) === ourFold) return { u, method: 'name', score: 1, kind: true, delta: 0 };
    const kindOk = kindOf(fold(u.name)) === ourKind;
    const base = Math.max(jaccard(ourTok, other), core(ourTok, other) * 0.9);
    if (core(ourTok, other) === 1) return { u, method: 'core', score: 1, kind: kindOk, delta: Math.abs(other.length - ourTok.length) };
    return { u, method: 'token', score: base, kind: kindOk, delta: Math.abs(other.length - ourTok.length) };
  }).sort((a, b) => b.score - a.score
    || Number(b.kind) - Number(a.kind)
    || a.delta - b.delta
    || a.u.name.length - b.u.name.length);
  const forced = HAND[ours.slug];
  if (forced) {
    const u = PORTAL_UNIS.find(x => x.id === forced);
    if (!u) throw new Error(`HAND: portal id ${forced} ro'yxatda yo'q (${ours.slug})`);
    if (handUsed.has(forced)) throw new Error(`HAND: ${forced} ikki marta biriktirilgan: ${handUsed.get(forced)} va ${ours.slug}`);
    handUsed.set(forced, ours.slug);
    accepted.push(row(ours, { u, method: 'hand' }, 1));
    continue;
  }
  if (NO_MATCH.has(ours.slug)) {
    missed.push({ our: ours.name, top: ['qo\'lda tekshirildi — portalda yo\'q'] });
    continue;
  }
  const best = scored[0];
  const runnerUp = scored[1];
  if (best && (best.method === 'domain' || best.method === 'name')) {
    accepted.push(row(ours, best, best.score));
    continue;
  }
  if (best && best.score >= 0.6) {
    const ambiguous = runnerUp && runnerUp.score >= best.score - 0.08;
    review.push({
      ...row(ours, best, best.score),
      ambiguous,
      alts: scored.filter(s => s.score >= Math.max(0.4, best.score - 0.25)).slice(1, 4).map(s => row(ours, s, s.score)),
    });
    continue;
  }
  missed.push({ our: ours.name, top: scored.slice(0, 4).map(s => `${s.u.name} (${s.score.toFixed(2)})`) });
}

function row(ours, hit, score) {
  const u = hit.u;
  return {
    our_id: ours.id,
    our_name: ours.name,
    portal_id: u.id,
    portal_name: u.name,
    portal_website: u.website ?? null,
    method: hit.method,
    score: Number(score.toFixed(2)),
    bakalavr: bakCount.get(u.id) ?? 0,
  };
}

writeFileSync(OUT, JSON.stringify({ accepted, review, missed }, null, 1));
console.log('=== avtomatik qabul (' + accepted.length + ') ===');
for (const r of accepted) console.log(`  [${r.method}] ${r.our_name}  ⇄  ${r.portal_name}  — ${r.bakalavr} bakalavr`);
console.log('\n=== KO\'Z BILAN TEKSHIRISH KERAK (' + review.length + ') ===');
for (const r of review) {
  console.log(`  ? ${r.our_name}  →  ${r.portal_name}  [${r.method} ${r.score}${r.ambiguous ? ', AMBIGUOUS' : ''}] — ${r.bakalavr} bakalavr`);
  for (const a of r.alts) console.log(`      altern: ${a.portal_name} (${a.score}) — ${a.bakalavr}`);
}
console.log('\n=== MOS TOPILMADI (' + missed.length + ') ===');
for (const m of missed) console.log(`  - ${m.our}  |  ${m.top.join(' ; ')}`);
console.log('\nyozildi:', OUT);
