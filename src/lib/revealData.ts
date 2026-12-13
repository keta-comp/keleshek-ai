/**
 * Bosqichli natija ochilishi (`ResultReveal`) uchun ma'lumot qatlami.
 *
 * Bu yerda hech narsa ixtiro qilinmaydi: universitetlar kasb katalogidagi
 * `career_universities` bog'lanishlari va `university_programs`dagi HAQIQIY
 * dastur nomlaridan, majburiy fanlar esa `university_subjects.is_primary`
 * ustunidan olinadi. Moslik so'z mosligi bo'lsa — alohida belgilanadi.
 */
import type { Career } from '../types';
import type { CatalogUniversity } from './universitySource';

/** Kasb kartasidagi fan ahamiyati (`career_subjects.importance`). */
export type RevealImportance = 'yuqori' | "o'rta" | 'asosiy';

export interface RevealCareer {
  title: string;
  score: number;
  category: string;
}

export interface RevealUniversity {
  /** Katalogdagi rasmiy nom. */
  name: string;
  /** Universitet katalogida ochiq qator bo'lmasa — `undefined`. */
  uni?: CatalogUniversity;
  /** `career_universities` dagi rasmiy bog'lanish. */
  linked: boolean;
  /** Qoraqalpoqistondagi muassasa (nom/shahar/viloyat mosligi). */
  local: boolean;
  /** Kasb so'zlariga mos dastur nomlari — `university_programs`dan. */
  programs: string[];
}

export interface RevealSubject {
  name: string;
  importance: RevealImportance;
  /** Bu fanni kirish fani deb ko'rsatgan OTMlar soni (haqiqiy hisob). */
  requiredBy: number;
}

export interface RevealMandatorySubject {
  /** Katalogdagi asl nom (`university_subjects.subject`). */
  name: string;
  /** Ko'rsatilgan OTMlarning nechtasida `is_primary`. */
  count: number;
  /** Qoraqalpoqiston OTMlarida «Ona tili» — Qoraqalpoq tili fani. */
  qqAlias: boolean;
}

/** Kasb kategoriyasi va universitet dastur nomlari orasidagi so'z mosligi. */
export const CATEGORY_KEYWORDS: Record<string, string[]> = {
  Tibbiyot: ['tibbiyot', 'davolash', 'stomatologiya', 'pediatriya', 'farmatsevtika', 'hamshirali'],
  Texnika: ['muhandislik', 'muhandisligi', 'texnika', 'texnologiya', 'mashinasozlik', 'energetika'],
  IT: [
    'aqlli', 'dasturiy', 'dasturlash', 'kompyuter', 'axborot', 'IT', "sun'iy intellekt",
    'injiniring', 'tarmoq', 'ma\'lumotlar', 'telekommunikatsiya', 'informatika',
  ],
  Pedagogika: ['pedagogika', "o'qitish", 'filolog', 'maktab', 'ta\'lim', 'onalari'],
  Huquq: ['huquq', 'yuridik', 'huquqshunoslik'],
  Arxitektura: ['arxitektura', 'qurilish', 'dizayn'],
  Iqtisod: ['iqtisod', 'moliya', 'bank', 'buxgalter'],
  "San'at": ['dizayn', 'san\'at', 'tasviriy', 'media', 'madaniyat', 'vokal'],
  Psixologiya: ['psixologiya', 'ijtimoiy'],
  Biznes: ['biznes', 'iqtisod', 'menejment', 'boshqaruv'],
  "Qishloq xo'jaligi": ['agronom', 'qishloq', 'veterinar', 'ekolog', 'zooinjeneriya', 'selektsiya'],
};

/** Harflar va raqamlar saqlanadi, qolgan belgilar o'chadi (apostrof shakllari bilan). */
function squash(value: string): string {
  return value
    .toLowerCase()
    // `ı` → `i`; i + kombinatsiya nuqtasi quyidagi filtr o'zi tushirib qoldiradi.
    .replace(/ı/g, 'i')
    .replace(/[^0-9a-z\u00C0-\u024F\u0400-\u04FF]+/g, '');
}

function words(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^0-9A-Za-z\u00C0-\u024F\u0400-\u04FF]+/)
    .filter(Boolean);
}

/**
 * Qisqa belgilar («IT») faqat alohida so'z bo'lsa mos keladi — aks holda
 * «abituriyent», «sifat» kabi so'zlar sun'iy moslik berardi.
 */
function matchesKeyword(text: string, keyword: string): boolean {
  const key = squash(keyword);
  if (!key) return false;
  if (key.length <= 3) return words(text).some(word => squash(word) === key);
  return squash(text).includes(key);
}

/** Qoraqalpoqiston va Nukus tumanlari. */
const LOCAL_TOKENS = [
  'qoraqalpogiston', 'qoraqalpoq', 'nukus', 'moynoq', 'toqrtkol', 'chimboy', 'beruniy',
  'taxiatosh', 'kungrad', 'mangit', 'ellikqala', 'amudarya', 'kongiroq', 'shumanay',
  'kegeyli', 'qanimex',
];

/** `region` bo'limi statik katalogda yo'q — nom va shahar ham tekshiriladi. */
export function isKarakalpakstan(
  uni: { name: string; city?: string; region?: string | null },
): boolean {
  const hay = squash(`${uni.name} ${uni.city ?? ''} ${uni.region ?? ''}`);
  return LOCAL_TOKENS.some(token => hay.includes(squash(token)));
}

/** Kasbning dastur nomlarida qidiriladigan so'zlari: kategoriya + teglar. */
export function careerKeywords(career: Career): string[] {
  const category = CATEGORY_KEYWORDS[career.category] ?? [career.category];
  return [...new Set([...category, ...career.tags])];
}

/** Rakam bo'yicha tartib: raqamsiz (mahalliy) OTMlar pastga tushadi. */
function rankOf(uni?: CatalogUniversity): number {
  return typeof uni?.ranking === 'number' && uni.ranking > 0 ? uni.ranking : 9999;
}

/**
 * Ochilishning 2-bosqichi: kasbga bog'langan OTMlar + dastur nomlari mos
 * keladigan muassasalar. Qoida (priority):
 *   rasmiy bog'lanish 100 · har bir mos dastur 10 (6 tadan ko'p emas) ·
 *   Qoraqalpoqiston 35 · grant 4.
 * Shu sabab mahalliy OTMlar faqat HAQIQIY dasturi bor bo'lsa tepaga chiqadi.
 */
export function buildRevealUniversities(
  career: Career,
  uniList: CatalogUniversity[],
  limit = 5,
): RevealUniversity[] {
  const keywords = careerKeywords(career);
  const linkedNames = new Set(career.universities.map(name => squash(name)));
  const found: (RevealUniversity & { priority: number })[] = [];

  for (const uni of uniList) {
    const programs = keywords.length
      ? [...new Set(uni.programs.filter(program => keywords.some(k => matchesKeyword(program, k))))]
      : [];
    const linked = linkedNames.has(squash(uni.name));
    if (!linked && programs.length === 0) continue;
    const local = isKarakalpakstan(uni);
    found.push({
      name: uni.name,
      uni,
      linked,
      local,
      programs: programs.slice(0, 4),
      priority:
        (linked ? 100 : 0) + Math.min(programs.length, 6) * 10 + (local ? 35 : 0) + (uni.hasGrant ? 4 : 0),
    });
  }

  found.sort(
    (a, b) =>
      b.priority - a.priority ||
      Number(b.local) - Number(a.local) ||
      rankOf(a.uni) - rankOf(b.uni) ||
      a.name.localeCompare(b.name, 'uz'),
  );

  if (found.length >= limit) return found.slice(0, limit);

  /** Katalog kartasida nomi bor, lekin OTM ro'yxatida topilmagan muassasalar. */
  const missing = career.universities
    .filter(name => !found.some(entry => squash(entry.name) === squash(name)))
    .map(name => ({
      name,
      uni: undefined,
      linked: true,
      local: isKarakalpakstan({ name }),
      programs: [],
    }));

  return [...found, ...missing].slice(0, limit);
}

/**
 * 3-bosqich uchun majburiy (asosiy) kirish fanlari — faqat ko'rsatilgan
 * OTMlarning `is_primary` qatorlari. Ma'lumot bo'lmasa bo'sh ro'yxat qaytadi,
 * interfeys ochiq «ma'lumot yo'q» yozuvini ko'rsatadi.
 */
export function buildMandatorySubjects(entries: RevealUniversity[]): RevealMandatorySubject[] {
  const counts = new Map<string, { name: string; count: number; onalari: boolean }>();
  for (const entry of entries) {
    for (const subject of entry.uni?.primarySubjects ?? []) {
      const key = squash(subject);
      if (!key) continue;
      const prev = counts.get(key);
      counts.set(key, {
        name: prev?.name ?? subject,
        count: (prev?.count ?? 0) + 1,
        onalari: (prev?.onalari ?? false) || subject.trim().toLowerCase().includes('ona'),
      });
    }
  }
  const hasLocal = entries.some(entry => entry.local);
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'uz'))
    .map(item => ({
      name: item.name,
      count: item.count,
      // Qoraqalpoqiston OTMlarida «Ona tili» fani Qoraqalpoq tili hisoblanadi.
      qqAlias: item.onalari && hasLocal,
    }));
}
