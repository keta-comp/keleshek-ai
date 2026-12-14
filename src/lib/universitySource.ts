/**
 * Universitet katalogi manbai va moslik dvigateli.
 *
 * Server sozlangan bo'lsa `universities` / `university_programs` /
 * `university_subjects` jadvallaridan o'qiladi; bo'lmasa statik
 * `src/data/universities.ts` ishlatiladi va bu interfeysda ochiq yoziladi.
 * Moslik faqat mavjud maydonlardan hisoblanadi — ixtiro qilingan ball yo'q.
 */
import { tr } from '../i18n';
import { universities as staticUniversities } from '../data/universities';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Career, University } from '../types';

export type Verification = 'verified' | 'unverified' | 'needs_review';

export interface CatalogUniversity extends University {
  /** DB'dagi tasdiqlash holati; statik nusxa — 'unverified'. */
  verification: Verification;
  sourceUrl: string | null;
  /**
   * `image` erkin litsenziya ostidagi haqiqiy foto boʻlsa — muallif,
   * litsenziya va fayl sahifasi (CC BY-SA atributsiyani talab qiladi).
   * Statik katalogda rasm yoʻq, uchala maydon ham null.
   */
  imageCredit: string | null;
  imageLicense: string | null;
  imageSourceUrl: string | null;
  /** DB'dan kelgan dasturlar soni (statikda programCount ishlatiladi). */
  programsFromDb: boolean;
  /** DB `short_name` — admin yozgan rasmiy qisqartma; hisoblangan `shortName`dan farqli. */
  shortNameOfficial: string | null;
  /** DB `slug` — yo'nalish kartasidagi OTM havolasi shu orqali ochiladi. Statikda yo'q. */
  slug: string | null;
  /**
   * DB `region` — Qoraqalpoqiston OTMlarini ajratish uchun kerak: `city`
   * ba'zan tuman nomi bilan almashgan, `region` esa viloyatni saqlaydi.
   * Statik katalogda bu maydon yo'q — null.
   */
  region: string | null;
  /** `university_subjects.is_primary = true` fanlar — kirishdagi asosiy fanlar. */
  primarySubjects: string[];
}

export interface UniversityCatalog {
  list: CatalogUniversity[];
  source: 'db' | 'static';
  notice: string | null;
}

export interface Recommendation {
  university: CatalogUniversity;
  score: number;
  reasons: string[];
}

const VERIFICATION_LABEL: Record<Verification, string> = {
  verified: 'Tasdiqlangan',
  unverified: 'Tekshirilmagan',
  needs_review: 'Ko‘rib chiqilishi kerak',
};

export function verificationLabel(value: Verification): string {
  return tr(VERIFICATION_LABEL[value]);
}

/** Mulkchilik shakli. Reyestrda bo'sh qatorlar — null (ixtiroq yo'l qo'yilmaydi). */
export function universityTypeLabel(value: University['type']): string {
  if (value === 'davlat') return tr('Davlat');
  if (value === 'xususiy') return tr('Xususiy');
  if (value === 'xorijiy') return tr('Xorijiy');
  return tr('Shakli ko‘rsatilmagan');
}

interface UniRow {
  id: string;
  slug?: string | null;
  name: string;
  short_name?: string | null;
  city?: string | null;
  region?: string | null;
  type?: string | null;
  logo?: string | null;
  image?: string | null;
  image_credit?: string | null;
  image_license?: string | null;
  image_source_url?: string | null;
  description?: string | null;
  rating?: number | string | null;
  review_count?: number | null;
  ranking?: number | null;
  established?: number | null;
  website?: string | null;
  tuition_min?: number | null;
  tuition_max?: number | null;
  has_grant?: boolean | null;
  languages?: string[] | null;
  verification_status?: string | null;
  source_url?: string | null;
  university_programs?: { name?: string | null; has_grant?: boolean | null }[] | null;
  university_subjects?: { subject?: string | null; is_primary?: boolean | null }[] | null;
}

function asVerification(value: string | null | undefined): Verification {
  return value === 'verified' || value === 'unverified' || value === 'needs_review' ? value : 'unverified';
}

/**
 * Fotobank (Pexels/Unsplash) rasmlari muassasa binosiga tegishli EMAS.
 * Ular boʻsh qaytariladi — aks holda kartochka begona kadrdni «shu
 * universitet» deb koʻrsatardi. `local-stack/fetch-university-images.mjs`
 * oʻrniga haqiqiy, litsenziyalangan foto topgach yoziladi.
 */
const STOCK_RE = /(pexels|unsplash|freepik|shutterstock|gettyimages|123rf)\.com/i;

function realPhoto(url: string | null | undefined) {
  return url && !STOCK_RE.test(url) ? url : '';
}

/** Nomdan bosh harflar yig'ishda tashlab yuboriladigan umumiy so'zlar. */
const ABBREV_STOP = new Set([
  'va', 'oliy', "ta'lim", 'talim', 'nomidagi', 'federal', 'byudjeti',
  'avtonom', 'autonom', 'muassasasi', 'muassasasining', 'universiteti',
  'universitet', 'university', 'instituti', 'akademiyasi', 'filiali',
  'shahridagi', 'the', 'of',
]);

const ABBREV_WORD_RE = /^[A-Za-z\u00C0-\u024F\u0400-\u04FF\u02BB\u02BC'’.-]+$/;

/**
 * Doira belgisi uchun qisqa nom: `short_name` bo'lmasa nomning bosh harflari.
 * Avvalgi `name.slice(0, 12)` «Collegium H», «D.I.Mendele» kabi to'qiqmat
 * hosil qilardi va kartochka doirasidan oqib chiqardi.
 */
function universityAbbrev(name: string, shortName?: string | null): string {
  const explicit = (shortName ?? '').trim();
  if (explicit) return explicit;
  // Qo'shtirnoq ichidagi yozma qisqartma birinchi navbatda: "MEI", "MMFI".
  const quoted = name.match(/[«"]([A-ZА-ЯЁ]{2,6})[»"]/);
  if (quoted) return quoted[1];
  const initials: string[] = [];
  for (const raw of name.split(/[\s,;]+/)) {
    const word = raw.replace(/^[«"']+|[»"'.…]+$/g, '');
    if (!word || !ABBREV_WORD_RE.test(word)) continue;
    // "D.I.Mendeleev" kabi nuqtali qisqartmaning harflari o'zi belgi.
    if (word.includes('.')) {
      initials.push(...word.replace(/[^A-Za-zА-Яа-яЁё]/g, '').toUpperCase().split(''));
      if (initials.length >= 3) break;
      continue;
    }
    const lower = word.toLowerCase().replace(/[\u02BB\u02BC\u2018\u2019`]/g, "'");
    if (ABBREV_STOP.has(lower) && initials.length) continue;
    initials.push(word[0].toUpperCase());
    if (initials.length >= 3) break;
  }
  return initials.slice(0, 3).join('') || name.slice(0, 2).toUpperCase();
}

/**
 * Roʻyxat/lenta uchun ixcham nom: rasmiy nomdagi byurokratik shakl qismi
 * («Federal davlat byudjeti oliy taʼlim muassasasining …») olib tashlanadi —
 * u muassasa identifikatsiyasiga aloqador emas va kartochkalarda nomni
 * 4–5 qatorga choʻzadi. Qolgan qismi oʻzgarmaydi (soxta qisqartirish yoʻq).
 */
const LEGAL_FORM_RE = /\s*\b(?:Federal\s+davlat\s+byudjeti\s+)?oliy\s+ta[’'‘]lim\s+muassasas(?:i|ining|ida)\b/gi;

export function universityDisplayName(name: string): string {
  return name
    .replace(LEGAL_FORM_RE, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/*
 * O'quvchi darhol taniydigan qisqartmalar (TDTU, TATU, WIUT, SamDU kabi).
 * Faqat umumiy foydalanuvda qo'llaniladigan, ishonchli shakllar — taxminiy
 * qisqartma o'ylab topilmaydi; moslamagan nomlar lentadan tashqarida qoladi.
 * Tartib muhim: aniqroq naqshlar birinchi tekshiriladi.
 */
const CURATED_ABBREV: [RegExp, string][] = [
  [/tashkent international university of education/, 'TIUE'],
  [/tashkent international university/, 'TIU'],
  [/vestminster|westminster/, 'WIUT'],
  [/inxa|inha/, 'IUT'],
  [/singapur menejmentni rivojlantirish|management development institute/, 'MDIST'],
  [/turin politexnika|torin politexnika/, 'TTPU'],
  [/vebster|webster/, 'Webster'],
  [/amiti|amity/, 'Amity'],
  [/puchon/, 'Puchon'],
  [/sharda/, 'Sharda'],
  [/acharya/, 'Acharya'],
  [/it-park/, 'IT-Park University'],
  [/tashkent metropolitan|metropolitan universitet/, 'TMU'],
  [/milliy texnologiya/, 'MISIS'],
  [/lomonosov|moskva davlat universiteti/, 'MGU'],
  [/xalqaro munosabatlar/, 'MGIMO'],
  [/bauman/, 'Bauman'],
  [/gubkin/, 'Gubkin'],
  [/pirogov/, 'Pirogov'],
  [/gersen/, 'Gersen'],
  [/plexanov/, 'Plexanov'],
  [/mendeleev/, 'Mendeleev'],
  [/qozon federal/, 'KFU'],
  [/sankt-peterburg/, 'SPbGU'],
  [/axborot texnologiyalari universiteti/, 'TATU'],
  [/toshkent davlat texnika universiteti/, 'TDTU'],
  [/toshkent davlat agrar/, 'TDAU'],
  [/arxitektura-qurilish universiteti/, 'TAQU'],
  [/toshkent farmatsevtika/, 'TFI'],
  [/toshkent kimyo-texnologiya/, 'TKTI'],
  [/to'qimachilik va yengil sanoat/, 'ToshTI'],
  [/jahon iqtisodiyoti va diplomatiya/, 'JIDU'],
  [/jahon tillari/, 'Jahon tillari'],
  [/o'zbekiston milliy universiteti/, "O'zMU"],
  [/milliy pedagogika/, 'Nizomiy'],
  [/davlat konservatoriyasi/, 'Konservatoriya'],
  [/samarqand davlat universiteti/, 'SamDU'],
  [/andijon davlat universiteti/, 'AndDU'],
  [/namangan davlat universiteti/, 'NamDU'],
  [/termiz davlat universiteti/, 'TerDU'],
  [/qarshi davlat universiteti/, 'QarshiDU'],
  [/guliston davlat universiteti/, 'GulDU'],
  [/farg'ona davlat universiteti/, 'FarDU'],
  [/urganch davlat universiteti/, 'UrDU'],
  [/navoiy davlat universiteti/, 'NavDU'],
  [/qo'qon davlat universiteti/, 'QoqonDU'],
  [/jizzax davlat pedagogika/, 'JDPU'],
  [/abu rayhon beruniy/, 'Beruniy'],
  [/al-xorazmiy/, 'Al-Xorazmiy'],
  [/alfraganus/, 'Alfraganus'],
  [/ma'mun/, "Ma'mun"],
  [/angren/, 'Angren'],
  [/oxus/, 'Oxus'],
  [/oriental/, 'Oriental'],
  [/cyber/, 'Cyber'],
  [/digital university/, 'Digital'],
  [/diplomat/, 'Diplomat'],
  [/\bemu\b/, 'EMU'],
  [/impuls/, 'Impuls'],
  [/team universiteti/, 'TEAM'],
  [/\bpdp\b/, 'PDP'],
  [/perfect/, 'Perfect'],
  [/\bprofi\b/, 'Profi'],
  [/renessans/, 'Renessans'],
  [/sarbon/, 'Sarbon'],
  [/sharq universiteti/, 'Sharq'],
  [/yangi asr/, 'Yangi Asr'],
  [/zarmed/, 'Zarmed'],
  [/turan international/, 'Turan IU'],
  [/turon universiteti/, 'Turon'],
  [/central asian medical/, 'CAMU'],
  [/central asian university/, 'CAU'],
];

/**
 * Marquee (decorativ lenta) uchun taniladigan qisqa nom: rasmiy DB/statik
 * `short_name` → taniydigan qisqartma → qo'shtirnoq ichidagi xolis nom
 * (≤26 belgi). Hisoblangan `shortName` (bosh harflar) bu yerga berilmaydi —
 * u "TIX/YO" kabi tushunarsiz kodlarni beradi. Hech biri mos kelmase null —
 * chaqiruvchi lenta uchun yozuvni o'tkazib yuboradi.
 */
export function universityMarqueeLabel(name: string, shortNameOfficial?: string | null): string | null {
  const explicit = (shortNameOfficial ?? '').trim();
  if (explicit) return explicit;
  const normalized = name.toLowerCase().replace(/[\u02BB\u02BC\u2018\u2019]/g, "'");
  for (const [re, label] of CURATED_ABBREV) {
    if (re.test(normalized)) return label;
  }
  const quoted = name.match(/[«"]([^«»"]{4,26})[»"]/);
  return quoted ? quoted[1].trim() : null;
}

/** DB'dagi universitetni ilova `University` shakliga keltiradi. */
function mapRow(
  row: UniRow,
  programNames: string[],
  programGrants: boolean,
  subjects: string[],
  primarySubjects: string[],
): CatalogUniversity {
  return {
    id: row.id,
    name: row.name,
    shortName: universityAbbrev(row.name, row.short_name),
    shortNameOfficial: (row.short_name ?? '').trim() || null,
    slug: (row.slug ?? '').trim() || null,
    region: (row.region ?? '').trim() || null,
    primarySubjects,
    city: row.city ?? row.region ?? tr('Aniqlanmagan'),
    type: (row.type === 'davlat' || row.type === 'xususiy' || row.type === 'xorijiy' ? row.type : null),
    logo: row.logo ?? '',
    image: realPhoto(row.image),
    imageCredit: realPhoto(row.image) ? row.image_credit ?? null : null,
    imageLicense: realPhoto(row.image) ? row.image_license ?? null : null,
    imageSourceUrl: realPhoto(row.image) ? row.image_source_url ?? null : null,
    rating: Number(row.rating ?? 0),
    reviewCount: row.review_count ?? 0,
    programs: programNames,
    programCount: programNames.length,
    tuitionMin: row.tuition_min ?? 0,
    tuitionMax: row.tuition_max ?? 0,
    hasGrant: Boolean(row.has_grant) || programGrants,
    admissionSubjects: subjects,
    description: row.description ?? '',
    established: row.established ?? 0,
    website: row.website ?? '',
    language: row.languages ?? [],
    ranking: row.ranking ?? undefined,
    verification: asVerification(row.verification_status),
    sourceUrl: row.source_url ?? null,
    programsFromDb: true,
  };
}

function fromStatic(): CatalogUniversity[] {
  // Statik katalogdagi `rating`, `reviewCount`, `ranking` — namuna sonlari, haqiqiy
  // sharh yoki ro'yxatdan olmagan. Ular interfeysga chiqmasligi shu yerda nolga
  // aylantiriladi: «baholanmagan» va «—» ko'rsatiladi. Talab summasi ham shu
  // qatordan: narx — pul, uni manbasiz ko'rsatishning imkoni yo'q.
  return staticUniversities.map(u => ({
    ...u,
    image: realPhoto(u.image),
    logo: realPhoto(u.logo),
    rating: 0,
    reviewCount: 0,
    tuitionMin: 0,
    tuitionMax: 0,
    ranking: undefined,
    verification: 'unverified' as const,
    sourceUrl: u.website || null,
    imageCredit: null,
    imageLicense: null,
    imageSourceUrl: null,
    programsFromDb: false,
    shortNameOfficial: u.shortName || null,
    slug: null,
    region: null,
    primarySubjects: [],
  }));
}

async function fetchUniversityCatalog(): Promise<UniversityCatalog> {
  if (!isSupabaseConfigured) {
    return {
      list: fromStatic(),
      source: 'static',
      notice: tr("Ma'lumot bazasi ulanmagan — brauzerdagi statik katalog ko‘rsatilmoqda."),
    };
  }
  try {
    // Bitta so'rov: dasturlar va fanlar ichki biriktirish (embed) orqali keladi.
    // Avval 217 UUID`li ikkita `in (...)` so'rovi ~8 KB URL hosil qilardi —
    // haqiqiy PostgREST chegaralariga uriladigan xavf.
    const { data: rows, error } = await supabase
      .from('universities')
      .select(
        'id, slug, name, short_name, city, region, type, logo, image, image_credit, image_license, image_source_url, description, rating, review_count, ranking, established, website, tuition_min, tuition_max, has_grant, languages, verification_status, source_url, university_programs(name, has_grant), university_subjects(subject, is_primary)',
      )
      .eq('is_active', true)
      .order('name')
      .limit(500);
    if (error || !rows?.length) {
      return {
        list: fromStatic(),
        source: 'static',
        notice: error
          ? tr('Katalog o‘qilmadi — statik nusxa ko‘rsatilmoqda.')
          : tr('Bazada hozircha faol universitet yo‘q — statik nusxa ko‘rsatilmoqda.'),
      };
    }

    const list = (rows as UniRow[]).map(row => {
      const own = row.university_programs ?? [];
      // Embed ichidagi tartibga tayinilmaymiz: asosiy fanlar shu yerda oldinga
      // chiqariladi, qolganlari nomi bo‘yicha — har yuklashda bir xil ro'yxat.
      const ownSubjects = [...(row.university_subjects ?? [])].sort(
        (a, b) => Number(b?.is_primary ?? false) - Number(a?.is_primary ?? false) ||
          String(a?.subject ?? '').localeCompare(String(b?.subject ?? ''), 'uz'),
      );
      return mapRow(
        row,
        // Bir dastur grant + kontrakt qatorlarida takrorlanadi — tartibni
        // saqlagan holda noyob nomlar qoldiriladi.
        [...new Set(own.map(p => p?.name).filter((n): n is string => Boolean(n)))],
        own.some(p => Boolean(p?.has_grant)),
        [...new Set(ownSubjects.map(s => s?.subject).filter((n): n is string => Boolean(n)))],
        [...new Set(ownSubjects.filter(s => s?.is_primary).map(s => String(s.subject)).filter(Boolean))],
      );
    });

    return { list, source: 'db', notice: null };
  } catch {
    return {
      list: fromStatic(),
      source: 'static',
      notice: tr('Server javob bermadi — statik katalog ko‘rsatilmoqda.'),
    };
  }
}

/**
 * Katalog ~500 qatorni bir so'rovda olib keladi — sahifalar orasida o'tganda
 * uni qayta tortish kerak emas (`directionProviders.ts`dagi kabi). Statik
 * fallback keshlanmaydi: server tiklansa keyingi tashrif haqiqiy ro'yxatni oladi.
 */
let pendingCatalog: Promise<UniversityCatalog> | null = null;

export function loadUniversityCatalog(): Promise<UniversityCatalog> {
  pendingCatalog ??= fetchUniversityCatalog().then(result => {
    if (result.source !== 'db') pendingCatalog = null;
    return result;
  });
  return pendingCatalog;
}

/** Ism solishtirish uchun: kichik harf, qavs/vergoil va qo'shimchalari olib tashlanadi. */
function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[(),.'.]/g, ' ')
    .replace(/\b(davlat|milliy|universal|university|universiteti|instituti|akademiyasi|filiali)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function nameMatches(careerSide: string, uniName: string): boolean {
  const a = normalize(careerSide);
  const b = normalize(uniName);
  if (!a || !b) return false;
  return b.includes(a) || a.includes(b) || a.split(' ').some(w => w.length > 4 && b.includes(w));
}

/**
 * Kasb kartasi va test profili asosidagi moslik.
 * Ball faqat solishtirish tartibida ishlatiladi — «ishonch foizi» deb
 * ko'rsatilmaydi, chunki kirish ballari hali tasdiqlanmagan.
 */
export function recommendUniversities(
  catalog: CatalogUniversity[],
  career: Career | null,
): Recommendation[] {
  if (!career) return [];
  const scored = catalog.map(university => {
    const reasons: string[] = [];
    let score = 0;

    const linked = career.universities.some(name => nameMatches(name, university.name));
    if (linked) {
      score += 45;
      reasons.push(tr('Kasb kartasida bu OTM ko‘rsatilgan.'));
    }

    const careerSubjects = new Set(career.subjects.map(s => normalize(s.name)));
    const overlap = university.admissionSubjects.filter(sub => careerSubjects.has(normalize(sub)));
    if (overlap.length > 0) {
      score += Math.min(30, overlap.length * 15);
      reasons.push(tr('Kirish fanlari kasb talablari bilan mos: {subjects}.', { subjects: overlap.join(', ') }));
    }

    const programHits = university.programs.filter(prog =>
      career.tags.some(tag => normalize(tag).length > 3 && normalize(prog).includes(normalize(tag))),
    );
    if (programHits.length > 0) {
      score += Math.min(20, programHits.length * 10);
      reasons.push(tr('Yo‘nalishlar mos keladi: {programs}.', { programs: programHits.slice(0, 2).join(', ') }));
    }

    return { university, score, reasons };
  });

  return scored
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score || a.university.name.localeCompare(b.university.name));
}

/**
 * «Mos OTMlar» ro'yxatining chuqligi tarifga bog'liq: bepulda qisqa tanlov,
 * Premiumda kengroq. Katalog, qidiruv va filtrlar hammasiga ochiq — bu faqat
 * avtomatik tavsiyaning qancha nomgacha cho'zilishi.
 */
export const RECOMMENDATION_LIMIT = { free: 3, premium: 10 } as const;

export function recommendationLimit(premium: boolean): number {
  return premium ? RECOMMENDATION_LIMIT.premium : RECOMMENDATION_LIMIT.free;
}
