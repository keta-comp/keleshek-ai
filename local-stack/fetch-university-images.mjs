/**
 * Universitetlar uchun HAQIQI binolar rasmini topadi (Vikipediya /
 * Vikombilar) va `universities.image` maydonini to'ldiradi.
 *
 *   node local-stack/fetch-university-images.mjs            # tekshiruv (yozmaydi)
 *   node local-stack/fetch-university-images.mjs --limit 20 # birinchi 20 yozuv
 *   node local-stack/fetch-university-images.mjs --apply     # bazaga yozadi
 *
 * Nima uchun Vikipediya: muassasa maqolasidagi bosh rasm va Vikomilardagi
 * fayllar erkin litsenziya ostida keladi va nom dalili bilan tekshiriladi.
 * Hech qanday rasm «taxmin qilib» qo'yilmaydi — dalil yetarli bo'lmasa yozuv
 * NULL holicha qoladi va hisobotda sababi bilan ko'rinadi.
 *
 * MUHIM: avvalgi 18 yozuvdagi `images.pexels.com` havolalari stok fotolar
 * edi (muassasa binosi emas), shuning uchun ular almashtiriladi.
 *
 * `--apply` bazani ochadi — server ishlayotgan paytda ISHLAMAYDI
 * (AGENTS.md: ikki yozuvchi xavfi). Avval serverni to'xtating.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { openStack } from './db.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '..', '.cache', 'uni-images.json');
const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');
const limitArg = argv.indexOf('--limit');
const LIMIT = limitArg >= 0 ? Number(argv[limitArg + 1]) : 0;
const SLEEP_MS = Number(process.env.KELESHEK_IMG_SLEEP || 90);
const VERBOSE = argv.includes('--verbose');
const log = (...a) => VERBOSE && console.log(...a);

/**
 * Vikimedia siyosati: foydalanuvchi agenti aniq bo'lishi shart.
 * HTTP sarlavhasi Latin-1 bo'lishi kerak — apostrof kabi belgilar fetch'ni
 * butunlay buzadi ("Cannot convert argument to a ByteString").
 */
const UA = 'KeleshekAI/1.0 (keleshek.uz education platform; contact admin@keleshek.uz)';

/**
 * Nomdagi yordamchi so'zlar: deyarli har bir OTMda uchraydi, shuning uchun
 * farq qilmaydi va moslik hisobiga kirmaydi. «Filial» bu ro'yxatda EMAS —
 * u alohida muassasa ekanini bildiradi (BRANCH_RE tekshiradi).
 */
const STOP = new Set([
  'va', 'hamda', 'the', 'of', 'and', 'nomidagi', 'agi', 'dagi', 'viloyati', 'viloyat', 'tuman', 'federal',
  'davlat', 'byudjeti', 'oliy', 'talim', 'talim', 'muassasa', 'muassasasi', 'muassasasining', 'avtonom',
  'milliy', 'xalq', 'respublikasi', 'shahridagi', 'xalqaro', 'international', 'institute', 'research',
  'national', 'vositasi', 'bilan',
]);

/**
 * Matnni so'zlarga bo'ladi.
 * Diqqat: Vikimediya fayllari «Ipak yoʻli» kabi U+02BB (ʻ) belgisi bilan
 * yozilgan — oddiy apostrof o'rniga ularni ham o'chirish kerak, aks holda
 * «yoli» ≠ «yo li» bo'lib hech narsa mos kelmaydi.
 */
function norm(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[ʻʼʾ’'`´′‛]/g, '')
    .replace(/ё/g, 'е')
    .replace(/[^a-z0-9а-я]+/gi, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

/** Muassasa «turi» (universitet/institut/akademiya) — nomning farqi emas. */
const TYPE_RE = /^(universit|universitet|institut|akadem|university|institute|academy|kolle|polytech)/i;

/** Nomning farq qiladigan bo'laklari: 3+ harfli, stop-ro'yxatdan tashqari. */
function keys(name) {
  return [...new Set(norm(name).filter(w => w.length >= 3 && !STOP.has(w)))];
}

/**
 * Fayl nomida nomda YO'Q bo'lgan qo'shimcha muassasa so'zlari chalkashlik
 * belgisi: «Samarqand davlat universiteti» so'roviga «Samarqand davlat
 * TIBBIYOT universiteti binosi» mos kelib qolishi mumkin.
 *
 * Ikkita sinf farqlanadi:
 *  - DENY — OTM turini o'zgartiruvchi so'zlar (tibbiyot, yuridik, …). Bular
 *    boshqa muassasa nomining bo'laklari, shuning uchun rad etiladi.
 *  - Qolgan noma'lum so'zlar — bo'lim/fakultet nomlari, yil, binoga tegishli
 *    umumiy so'zlar («biologiya fakulteti», «WikiTargʻibot 2023») — ruxsat.
 */
const EXTRA_DENY = new Set([
  'tibbiyot', 'tibbiy', 'meditsina', 'pedagogika', 'pedagog', 'iqtisodiyot', 'iqtisodiy', 'yuridik', 'huquq',
  'stomatologiya', 'stomatologik', 'texnologiya', 'texnik', 'qurilish', 'arxitektura', 'muhandislik', 'sanat',
  'sport', 'teatr', 'konservatoriya', 'musiqa', 'rassomchilik', 'xoreografiya', 'turizm', 'moliya', 'bank',
  'banking', 'logistika', 'transport', 'aviatsiya', 'harbiy', 'politsiya', 'xorij', 'lingvistika',
  'farmatsevtika', 'veterinariya', 'agrotexnologiya', 'energetika', 'geologiya', 'neft', 'gaz',
  'metallurgiya', 'mashinasozlik', 'elektronika', 'telekommunikatsiya', 'avtomobil', 'temir',
  'melioratsiya', 'hayvonot', 'sanatshunoslik',
  // Inglizcha birodar-OTM farqlovchilari («University of Education» …)
  'education', 'medicine', 'medical', 'economics', 'engineering', 'business', 'agriculture', 'chemistry',
]);

/**
 * Sarlavha/fayl nomi berilgan nomga mosmi.
 * Nima uchun shunday: «Farmatsevtika texnik universiteti» so'roviga
 * «Tabriz tibbiyot fanlari universiteti» umumiy so'zlar bilan javob beradi —
 * rasm butun boshli boshqa muassasaniki bo'lib qoladi. Shuning uchun
 * «turi»dan tashqari barcha nom bo'laklari sarlavhada topilishi shart
 * (faqat 4+ bo'lakli nomlarda bitta bo'lak tushib qolishi mumkin), va
 * sarlavhada nomga tegishli bo'lmagan yangi muassasa so'zi bo'lmasligi kerak.
 */
function gate(nameKeys, title) {
  const hay = norm(title);
  const has = k => hay.some(h => h === k || h.startsWith(k) || k.startsWith(h));
  const nonType = nameKeys.filter(k => !TYPE_RE.test(k));
  const type = nameKeys.filter(k => TYPE_RE.test(k));
  const missing = nonType.filter(k => !has(k));
  const allowMiss = nonType.length >= 4 ? 1 : 0;
  const typeHit = type.length ? type.filter(has).length >= 1 : nonType.length >= 2;
  const unknownToken = h =>
    !nonType.some(k => k === h || k.startsWith(h) || h.startsWith(k)) &&
    !type.some(k => k === h || k.startsWith(h) || h.startsWith(k));
  const extra = hay.filter(
    h =>
      h.length >= 4 &&
      /\p{L}/u.test(h) &&
      !STOP.has(h) &&
      !TYPE_RE.test(h) &&
      unknownToken(h) &&
      [...EXTRA_DENY].some(d => h.startsWith(d) || d.startsWith(h)),
  );
  return {
    ok: missing.length <= allowMiss && typeHit && nonType.length >= 1 && extra.length === 0,
    hits: nonType.length - missing.length,
    need: nonType.length,
    missing: missing.join(','),
    extra: extra.join(','),
  };
}

/** Tanlov uchun eng kuchli dalil matni: fayl nomi yoki maqola sarlavhasi. */
function pickTitle(r) {
  const p = r.pick;
  if (p.title) return p.title;
  // Eski hisobotdagi wiki tanlovlarida sarlavha `evidence` ichida:
  // «uz: <sarlavha> (2/2)».
  const m = String(p.evidence || '').match(/^[a-z]{2}: (.*) \(\d+\/\d+\)$/);
  return m ? m[1] : p.file || '';
}

/** Hisobotdagi tanlovlarni qayta tekshiradi (qoida yangilanganda). */
function revalidate(list) {
  let dropped = 0;
  for (const r of list) {
    if (!r.pick) continue;
    const check = gate(keys(r.name), pickTitle(r));
    if (!check.ok) {
      r.pick = null;
      r.logoOnly = null;
      r.status = `qayta tekshiruvda rad etildi (${
        check.extra
          ? `ortiqcha: ${check.extra}`
          : check.missing
            ? `yetishmaydi: ${check.missing}`
            : 'turi mos emas'
      })`;
      dropped++;
    }
  }
  return dropped;
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function api(base, params) {
  const url = new URL(base);
  Object.entries({ format: 'json', ...params }).forEach(([k, v]) => url.searchParams.set(k, String(v)));
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
      if (res.status === 429) {
        await sleep(1200 * (attempt + 1));
        continue;
      }
      if (!res.ok) return { error: `HTTP ${res.status}` };
      return await res.json();
    } catch (err) {
      await sleep(700 * (attempt + 1));
      if (attempt === 2) return { error: String(err && err.message) };
    }
  }
  return { error: 'retry tugadi' };
}

const WIKIS = {
  uz: 'https://uz.wikipedia.org/w/api.php',
  ru: 'https://ru.wikipedia.org/w/api.php',
  en: 'https://en.wikipedia.org/w/api.php',
};
const COMMONS = 'https://commons.wikimedia.org/w/api.php';
const LOGO_RE = /(logo|emblem|crest|seal|armory|coat[_ -]?of[_ -]?arms|gerb|shakli|belgi|эмблема|герб|логотип|logotip)/i;

/**
 * Filial/asosiy binosini chalkashtirmaslik uchun: «Toshkent … universiteti»
 * so'roviga «… universitetining Qarshi filiali» ham to'liq mos keladi, lekin
 * u boshqa shahardagi bino.
 */
const BRANCH_RE = /(filial|vakolatxona|filiali|branch|predstavitelstvo)/i;

/** Maqolani topib, bosh rasmini (pageimage) qaytaradi. */
async function fromWiki(lang, name, nameKeys) {
  const found = await api(WIKIS[lang], {
    action: 'query', list: 'search', srsearch: name, srlimit: 4, srsort: 'relevance',
  });
  const hits = found?.query?.search ?? [];
  log(`   [wiki:${lang}] error=${found?.error ?? '-'} hits=${hits.length} → ${hits.map(h => h.title).join(' / ').slice(0, 120)}`);
  for (const hit of hits) {
    const title = hit.title;
    // Dalil FAQAT sarlavhadan: matn bo'laklari («tibbiyot universiteti»)
    // boshqa muassasalar bilan ham o'xshash, rasm chalkashib ketadi.
    const score = gate(nameKeys, title);
    if (!score.ok) {
      log(`     ✗ ${title}: sarlavha ${score.hits}/${score.need} yetishmaydi: ${score.missing || '-'}`);
      continue;
    }
    if (BRANCH_RE.test(title) !== BRANCH_RE.test(name)) {
      log(`     ✗ ${title}: filial/bino mos kelmaydi`);
      continue;
    }
    const detail = await api(WIKIS[lang], {
      action: 'query', titles: title, prop: 'pageimages|info', piprop: 'thumbnail|name',
      pithumbsize: 960, inprop: 'url',
    });
    const page = Object.values(detail?.query?.pages ?? {})[0];
    const thumb = page?.thumbnail?.source;
    const file = page?.pageimage;
    if (!thumb || !file) {
      log(`     ✗ ${title}: maqolada bosh rasm yo'q`);
      continue;
    }
    // PNG odatda gerb/emblem: kartonka rasmi emas, `logo` ustuniga yoziladi.
    const isLogo = LOGO_RE.test(file) || /\.png$/i.test(file);
    return {
      kind: isLogo ? 'logo' : 'photo',
      title,
      thumb,
      file,
      source: page.fullurl || `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title)}`,
      credit: `${title} — ${lang}.wikipedia.org`,
      license: 'CC (fayl sahifasida)',
      evidence: `${lang}: ${title} (${score.hits}/${score.need})`,
    };
  }
  return null;
}

/** Vikomilardan: fayl NOMIDA nom bo'laklari bo'lgan rasm (eng kuchli dalil). */
async function fromCommons(name, nameKeys, city) {
  // «…» va "…" belgilari qidiruvni buzadi: ularni olib tashlab, so'ng
  // butun nomni qo'shtirnoqqa olib ikkinchi bo'lib urinamiz.
  const plain = name.replace(/[«»""„]/g, ' ').replace(/\s+/g, ' ').trim();
  const shortKeys = nameKeys.filter(k => !TYPE_RE.test(k)).slice(0, 4).join(' ');
  const typeWord = nameKeys.find(k => TYPE_RE.test(k)) ?? '';
  // Uchinchi variant: «davlat/xalqaro» kabi so'zlarsiz qisqa nom — fayl
  // nomlari ko'pincha shunday qisqartirilgan. Dalil baribir gate() tekshiradi.
  const queries = [
    `${plain} ${city ?? ''}`.trim(),
    `${shortKeys} ${typeWord}`.trim(),
    `"${plain}"`,
  ].filter((q, i, all) => q && all.indexOf(q) === i);
  for (const q of queries) {
    const found = await api(COMMONS, {
      action: 'query', generator: 'search', gsrnamespace: 6, gsrlimit: 8, gsrsearch: q,
      prop: 'imageinfo', iiprop: 'url|extmetadata|size|mime', iiurlwidth: 960,
    });
    const pages = Object.values(found?.query?.pages ?? {});
    log(`   [commons] q="${q.slice(0, 50)}" error=${found?.error ?? '-'} pages=${pages.length}`);
    const photos = [];
    const logos = [];
    for (const p of pages) {
      const info = (p.imageinfo || [])[0];
      if (!info) continue;
      const mime = String(info.mime || '');
      if (!/^image\/(jpeg|png|webp)$/i.test(mime)) continue;
      const score = gate(nameKeys, p.title);
      if (!score.ok) {
        log(`     ✗ ${p.title}: ${score.hits}/${score.need} yetishmaydi: ${score.missing || '-'}`);
        continue;
      }
      if (BRANCH_RE.test(p.title) !== BRANCH_RE.test(name)) {
        log(`     ✗ ${p.title}: filial/bino mos kelmaydi`);
        continue;
      }
      if (info.width < 600 || info.height < 400) {
        log(`     ✗ ${p.title}: kichik ${info.width}x${info.height}`);
        continue;
      }
      const meta = info.extmetadata || {};
      const license = (meta.LicenseShortName && meta.LicenseShortName.value) || '';
      if (/fairuse|non-free|PD-text/i.test(license)) continue;
      let author = ((meta.Artist && meta.Artist.value) || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      if (author.length > 90) author = `${author.slice(0, 87)}…`;
      const pick = {
        kind: LOGO_RE.test(p.title) || mime === 'image/png' ? 'logo' : 'photo',
        title: p.title,
        thumb: info.thumburl || info.url,
        file: p.title.replace(/^File:/, ''),
        source: info.descriptionurl || p.fullurl || '',
        credit: author || p.title.replace(/^File:/, ''),
        license: license || 'CC',
        evidence: `commons: ${p.title} (${score.hits}/${score.need})`,
        area: (info.width || 0) * (info.height || 0),
      };
      (pick.kind === 'photo' ? photos : logos).push(pick);
    }
    // Katta rasm tanlanadi: kichik kadrlar (esashik, taxta) koʻpincha binoni
    // koʻrsatmaydi — kartochka 960px kenglikda chiqadi.
    const best = [...photos, ...logos].sort((a, b) => b.area - a.area)[0];
    if (best) return best;
  }
  return null;
}

async function resolveOne(row) {
  const nameKeys = keys(row.name);
  log(`\n▶ ${row.name} [${row.city ?? '-'}] keys=${nameKeys.join(',')}`);
  if (nameKeys.length < 2) return { status: 'nom juda qisqa', pick: null };
  const attempts = [
    () => fromWiki('uz', row.name, nameKeys),
    () => fromCommons(row.name, nameKeys, row.city),
    () => fromWiki('en', row.name, nameKeys),
    () => fromWiki('ru', row.name, nameKeys),
  ];
  /**
   * Gerb/PNG — bu bino surati emas. `logo` ustuni hozircha bo'sh qoladi:
   * litsenziya ma'lumotini bir ustunjuftda saqlash chalkash bo'lardi, kartochkada
   * esa gerb «universitet binosi»dek ko'rinadi. Shuning uchun bunday topilma
   * hisobotga yoziladi, lekin bazaga yozilmaydi.
   */
  let logoOnly = null;
  for (const run of attempts) {
    const pick = await run();
    if (!pick) {
      await sleep(SLEEP_MS);
      continue;
    }
    if (pick.kind === 'photo') return { status: 'foto topildi', pick };
    logoOnly = logoOnly ?? pick;
    log(`   ◆ gerb/PNG (${pick.file}) — foto izlash davom etadi`);
  }
  if (logoOnly) return { status: 'faqat gerb/logo topildi', pick: null, logoOnly };
  return { status: 'mos rasm topilmadi', pick: null };
}

// ── asosiy oqim ────────────────────────────────────────────────────────────
// Tarmoq so'rovlari bir marta bajariladi va .cache/uni-images.json yoziladi;
// `--apply --from <shu fayl>` bazani qayta qidirmasdan yozadi.
const fromArg = argv.indexOf('--from');
let results;
if (fromArg >= 0) {
  results = JSON.parse(readFileSync(resolve(argv[fromArg + 1]), 'utf8'));
  console.log(`Hisobotdan o'qildi: ${results.length} yozuv`);
} else {
  const cached = join(HERE, '..', '.cache', 'unis.json');
  if (!existsSync(cached)) {
    console.log(
      'Avval ro\'yxatni oling: curl "http://127.0.0.1:54321/rest/v1/universities?select=id,name,slug,city,website,logo,image&limit=300" -o .cache/unis.json'
    );
    process.exit(1);
  }
  results = await collect(JSON.parse(readFileSync(cached, 'utf8')));
  if (LIMIT === 0) {
    mkdirSync(dirname(OUT), { recursive: true });
    writeFileSync(OUT, JSON.stringify(results, null, 2));
    console.log(`Hisobot: ${OUT}`);
  }
}
const dropped = revalidate(results);
if (dropped) console.log(`Qayta tekshiruv: ${dropped} tanlov rad etildi`);
summarize(results);

if (APPLY) {
  const stack = await openStack({ dataDir: process.env.KELESHEK_PGDATA || join(HERE, 'pgdata-fresh') });
  await writeDb(stack, results);
  await stack.close();
}

async function collect(list) {
  const source = LIMIT > 0 ? list.slice(0, LIMIT) : list;
  const out = [];
  for (let i = 0; i < source.length; i++) {
    const row = source[i];
    const { status, pick, logoOnly } = await resolveOne(row);
    out.push({
      id: row.id,
      slug: row.slug,
      name: row.name,
      city: row.city,
      oldImage: row.image || null,
      oldLogo: row.logo || null,
      oldWasStock: /images\.pexels\.com/i.test(String(row.image || '')),
      status,
      pick,
      logoOnly: logoOnly ?? null,
    });
    if ((i + 1) % 20 === 0) console.log(`  ${i + 1}/${source.length} · topildi ${out.filter(r => r.pick).length}`);
    await sleep(SLEEP_MS);
  }
  return out;
}

function summarize(list) {
  const photos = list.filter(r => r.pick && r.pick.kind === 'photo');
  const crests = list.filter(r => !r.pick && r.logoOnly);
  const none = list.filter(r => !r.pick && !r.logoOnly);
  console.log('');
  console.log(`jami: ${list.length} | foto: ${photos.length} | faqat gerb: ${crests.length} | topilmadi: ${none.length}`);
  console.log(`stok almashtiriladigan: ${list.filter(r => r.oldWasStock).length}`);
  console.log('\nNamunalar:');
  photos.slice(0, 8).forEach(r => console.log(`  ✓ ${r.name}\n    ${r.pick.file}\n    ${r.pick.evidence} · ${r.pick.license}`));
  crests.slice(0, 4).forEach(r => console.log(`  ◆ (gerb) ${r.name} — ${r.logoOnly.evidence}`));
  console.log('\nRasmsiz qoladiganlar (birinchi 10):');
  none.slice(0, 10).forEach(r => console.log(`  · ${r.name}`));
}

/** Rasm havolasi hozir ochiladimi? Bazaga o'lik manzil yozilmaydi. */
async function urlAlive(url) {
  try {
    const res = await fetch(url, { method: 'GET', headers: { 'User-Agent': UA, Range: 'bytes=0-1023' } });
    return res.ok || res.status === 206;
  } catch {
    return false;
  }
}

async function writeDb(stack, list) {
  let photos = 0;
  let cleared = 0;
  let dead = 0;
  const STOCK = /images\.pexels\.com/i;
  for (const r of list) {
    if (!r.pick) {
      // Dalilli foto topilmagan yozuvda stok rasm qoldirilmaydi: kartochka
      // «bino surati yoʻq» holatiga qaytadi (yashirin aldash yoʻq).
      if (STOCK.test(String(r.oldImage || '')) || STOCK.test(String(r.oldLogo || ''))) {
        await stack.query(
          `update public.universities
              set image = case when image ~* 'pexels' then null else image end,
                  logo = case when logo ~* 'pexels' then null else logo end,
                  image_credit = case when image ~* 'pexels' then null else image_credit end,
                  image_license = case when image ~* 'pexels' then null else image_license end,
                  image_source_url = case when image ~* 'pexels' then null else image_source_url end
            where id = $1::uuid`,
          [r.id]
        );
        cleared++;
      }
      continue;
    }
    const p = r.pick;
    if (!(await urlAlive(p.thumb))) {
      dead++;
      console.log(`  ✗ o'lik havola, yozilmadi: ${r.name}`);
      continue;
    }
    photos++;
    await stack.query(
      `update public.universities
          set image = $1, image_credit = $2, image_license = $3, image_source_url = $4, image_updated_at = now()
        where id = $5::uuid`,
      [p.thumb, p.credit.slice(0, 300), String(p.license).slice(0, 120), p.source, r.id]
    );
  }
  console.log('');
  console.log(`Yozildi — foto: ${photos}, stok tozalandi: ${cleared}, o'lik havola: ${dead}`);
}
