/**
 * Kasblar katalogi manbai.
 *
 * Universitetlar uchun `universitySource.ts` qoidasi bu yerda ham ishlaydi:
 * backend sozlangan bo'lsa `careers` + bog'liq jadvallar o'qiladi, aks holda
 * yoki bazada yozuv bo'lmasa statik `src/data/careers.ts` ishlatiladi — va bu
 * interfeysda ochiq yoziladi.
 *
 * Muammo shundaki, admin paneli (`CatalogSections.tsx → CareersSection`)
 * `careers` jadvalini tahrirlaydi, sahifalar esa statik massivni o'qiyotgan
 * edi: administrator maoshni yoki ko'nikmani o'zgartirsa, o'quvchi buni
 * ko'rmaydi. Bu fayl shu ikki manzarni bitta qilib bog'laydi.
 *
 * Yo'l xaritasi (`roadmap`) bazada saqlanmaydi — u tahririyat matni. Shuning
 * uchun u faqat statik kartada bor; bazadagi yangi kasb uchun bo'sh qoladi va
 * sahifa bo'limni chiqarmaydi.
 */
import { tr } from '../i18n';
import { careers as staticCareers } from '../data/careers';
import { isSupabaseConfigured, supabase } from './supabase';
import type { Career } from '../types';

export type CareerVerification = 'verified' | 'unverified' | 'needs_review';

export interface CatalogCareer extends Career {
  /** Admin panelidagi tasdiqlash holati; statik karta — 'unverified'. */
  verification: CareerVerification;
  sourceUrl: string | null;
  /** `true` — yozuv ma'lumot bazasidan o'qildi. */
  fromDb: boolean;
}

export interface CareerCatalog {
  list: CatalogCareer[];
  source: 'db' | 'static';
  notice: string | null;
}

interface SkillRow { name?: string | null; level?: number | string | null }
interface SubjectRow { subject?: string | null; importance?: string | null; fan_key?: string | null }
interface CareerUniversityRow { universities?: { name?: string | null } | null }

interface CareerRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  long_description?: string | null;
  icon?: string | null;
  image?: string | null;
  salary_min?: number | null;
  salary_max?: number | null;
  demand?: string | null;
  study_years?: number | null;
  education_level?: string | null;
  work_type?: string | null;
  opportunities?: string[] | null;
  tags?: string[] | null;
  verification_status?: string | null;
  source_url?: string | null;
  career_categories?: { name?: string | null } | null;
  career_skills?: SkillRow[] | null;
  career_subjects?: SubjectRow[] | null;
  career_universities?: CareerUniversityRow[] | null;
}

const CAREER_SELECT =
  'id, slug, name, description, long_description, icon, image, salary_min, salary_max, demand, study_years, education_level, work_type, opportunities, tags, verification_status, source_url, career_categories(name), career_skills(name, level), career_subjects(subject, importance, fan_key), career_universities(universities(name))';

const DEMANDS = ['yuqori', "o'rta", 'past'] as const;

/**
 * Bazada `demand` bo'sh bo'lsa `null` qoladi: «o'rta» deb to'ldirish ma'lumot
 * yo'qligini bordek ko'rsatish edi. Interfeys `null`ni «Aniqlanmagan» qiladi.
 */
function asDemand(value: string | null | undefined): Career['demand'] {
  return (DEMANDS as readonly string[]).includes(String(value)) ? (value as Career['demand']) : null;
}

function asImportance(value: string | null | undefined): 'yuqori' | "o'rta" | 'asosiy' {
  return value === 'yuqori' || value === 'asosiy' ? value : "o'rta";
}

function asVerification(value: string | null | undefined): CareerVerification {
  return value === 'verified' || value === 'needs_review' ? value : 'unverified';
}

/** Statik karta — yo'l xaritasi va ba'zi matnlar faqat shu yerda. */
function staticTwin(slug: string): Career | undefined {
  return staticCareers.find(c => c.slug === slug);
}

function mapRow(row: CareerRow): CatalogCareer {
  const fallback = staticTwin(row.slug);
  return {
    id: row.id,
    slug: row.slug,
    title: row.name,
    category: row.career_categories?.name?.trim() || tr('Turkumi ko‘rsatilmagan'),
    icon: row.icon?.trim() || fallback?.icon || '💼',
    description: row.description,
    longDescription: row.long_description?.trim() || row.description,
    // Bo'sh chegara — `null`: «0 so'm» ma'lumotning yo'qligini haqiqiy
    // raqamdek ko'rsatish xato.
    salary: { min: row.salary_min ?? null, max: row.salary_max ?? null },
    demand: asDemand(row.demand),
    studyYears: row.study_years ?? null,
    educationLevel: row.education_level?.trim() || '',
    type: row.work_type?.trim() || '',
    skills: (row.career_skills ?? [])
      .map(s => ({ name: String(s?.name ?? '').trim(), level: Math.max(0, Math.min(100, Number(s?.level ?? 0))) }))
      .filter(s => s.name),
    subjects: (row.career_subjects ?? [])
      .map(s => ({
        name: String(s?.subject ?? '').trim(),
        importance: asImportance(s?.importance),
        // Kurslar shu kalit orqali topiladi (`course_fans`); statik kartada
        // kalit yo'q — bo'lim ko'rsatilmaydi, JS normalizator yozilmaydi.
        fanKey: s?.fan_key ? String(s.fan_key) : null,
      }))
      .filter(s => s.name),
    universities: (row.career_universities ?? [])
      .map(cu => String(cu?.universities?.name ?? '').trim())
      .filter(Boolean),
    opportunities: (row.opportunities ?? []).filter(Boolean),
    roadmap: fallback?.roadmap ?? [],
    tags: (row.tags ?? []).filter(Boolean),
    image: row.image?.trim() || fallback?.image || '',
    verification: asVerification(row.verification_status),
    sourceUrl: row.source_url ?? null,
    fromDb: true,
  };
}

function fromStatic(): CatalogCareer[] {
  return staticCareers.map(c => ({
    ...c,
    verification: 'unverified',
    sourceUrl: null,
    fromDb: false,
  }));
}

async function fetchCareerCatalog(): Promise<CareerCatalog> {
  if (!isSupabaseConfigured) {
    return {
      list: fromStatic(),
      source: 'static',
      notice: tr("Ma'lumot bazasi ulanmagan — brauzerdagi statik kasblar kartasi ko'rsatilmoqda."),
    };
  }
  try {
    const { data, error } = await supabase
      .from('careers')
      .select(CAREER_SELECT)
      .eq('is_active', true)
      .order('name')
      .limit(200);

    if (error || !data?.length) {
      return {
        list: fromStatic(),
        source: 'static',
        notice: error
          ? tr("Kasblar o'qilmadi — statik karta ko'rsatilmoqda.")
          : tr("Bazada hozircha faol kasb yo'q — statik karta ko'rsatilmoqda."),
      };
    }
    return { list: (data as CareerRow[]).map(mapRow), source: 'db', notice: null };
  } catch {
    return {
      list: fromStatic(),
      source: 'static',
      notice: tr('Server javob bermadi — statik kasblar kartasi ko‘rsatilmoqda.'),
    };
  }
}

/**
 * Kasblar kartasi ham butun sessiya davomida o'zgarmaydi — bir marta tortiladi
 * (`directionProviders.ts`dagi kabi). Statik fallback keshlanmaydi.
 */
let pendingCatalog: Promise<CareerCatalog> | null = null;

export function loadCareerCatalog(): Promise<CareerCatalog> {
  pendingCatalog ??= fetchCareerCatalog().then(result => {
    if (result.source !== 'db') pendingCatalog = null;
    return result;
  });
  return pendingCatalog;
}

export function findCareer(list: CatalogCareer[], slug: string): CatalogCareer | undefined {
  const wanted = slug.trim().toLowerCase();
  return list.find(c => c.slug.toLowerCase() === wanted);
}

/**
 * Saqlangan natija (test yoki yo'l xaritasi) dagi kasb kartasini joriy
 * katalog bilan almashtiradi. Kartalar `slug` bo'yicha tanlanadi: administrator
 * maoshni yoki nomni o'zgartirsa, eski sessiyadan tiklangan natija ham shu
 * yangi qiymatni ko'rsatadi. Katalogda bo'lmasa statik karta qoladi va
 * `fromDb: false` bilan belgilanadi.
 */
export function resolveCareer(career: Career, catalog: CareerCatalog | null): CatalogCareer {
  const fresh = catalog?.list.find(c => c.slug === career.slug);
  if (fresh) return fresh;
  const twin = staticTwin(career.slug);
  if (twin) return { ...twin, verification: 'unverified', sourceUrl: null, fromDb: false };
  return { ...career, verification: 'unverified', sourceUrl: null, fromDb: false };
}
