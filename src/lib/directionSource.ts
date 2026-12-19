/**
 * Kasb → rasmiy o'qish yo'nalishi (8 xonali kod) va kirish fanlari qatlami.
 *
 * Bu katalog ixtirsiz ishlaydi: har qator `source_url` va `source_year` bilan
 * keladi, manbasiz yo'nalish `src/data/studyDirections.ts`ga ham, bazaga ham
 * tushirilmaydi. Baza ulanganda `study_directions` birinchi, aks holda statik
 * nusxa ishlatiladi.
 */
import { STUDY_DIRECTIONS, type StudyDirectionSeed } from '../data/studyDirections';
import { tr } from '../i18n';
import { isSupabaseConfigured, supabase } from './supabase';

export interface StudyDirection {
  code: string;
  name: string;
  group: string | null;
  degreeLevel: string;
  fan1: string;
  fan2: string;
  /**
   * Bazadagi GENERATED ustunlar (`20261219180000`). Kurslar shu kalit bo'yicha
   * topiladi — JS ikkinchi normalizator yozmaydi, shuning uchun statik
   * nusxada kalit yo'q (`null`) va kurs bo'limi umuman ko'rsatilmaydi.
   */
  fan1Key: string | null;
  fan2Key: string | null;
  note: string | null;
  /** Manba jadvalidagi qator raqami (T/r) — tekshirish izi. */
  sourceRow: number | null;
  sourceUrl: string;
  sourceYear: string | null;
  /** 'verified' — rasmiy manba; 'needs_review' — aggregator, tekshirish kerak. */
  verification: 'verified' | 'unverified' | 'needs_review';
  careers: string[];
  priority: number;
}

export interface DirectionCatalog {
  list: StudyDirection[];
  source: 'db' | 'static';
  notice: string | null;
}

interface DirectionRow {
  code?: string | null;
  name?: string | null;
  group_name?: string | null;
  degree_level?: string | null;
  fan1?: string | null;
  fan2?: string | null;
  fan1_key?: string | null;
  fan2_key?: string | null;
  fan_note?: string | null;
  source_row?: number | string | null;
  source_url?: string | null;
  source_year?: string | null;
  verification_status?: string | null;
  career_directions?: { priority?: number | string | null; careers?: { slug?: string | null } | null }[] | null;
}

const DIRECTION_SELECT =
  'code, name, group_name, degree_level, fan1, fan2, fan1_key, fan2_key, fan_note, source_row, source_url, source_year, verification_status, career_directions(priority, careers(slug))';

function asVerification(value: string | null | undefined): StudyDirection['verification'] {
  return value === 'verified' || value === 'needs_review' ? value : 'unverified';
}

function fromSeed(seed: StudyDirectionSeed): StudyDirection {
  return {
    code: seed.code,
    name: seed.name,
    group: seed.group ?? null,
    degreeLevel: seed.degree ?? 'bakalavr',
    fan1: seed.fan1,
    fan2: seed.fan2,
    fan1Key: null,
    fan2Key: null,
    note: seed.note ?? null,
    sourceRow: seed.sourceRow ?? null,
    sourceUrl: seed.sourceUrl,
    sourceYear: seed.sourceYear ?? null,
    verification: seed.verification ?? 'verified',
    careers: seed.careers,
    priority: seed.priority ?? 0,
  };
}

function mapRow(row: DirectionRow): StudyDirection | null {
  const code = String(row.code ?? '').trim();
  const name = String(row.name ?? '').trim();
  const fan1 = String(row.fan1 ?? '').trim();
  const fan2 = String(row.fan2 ?? '').trim();
  const sourceUrl = String(row.source_url ?? '').trim();
  if (!/^\d{8}$/.test(code) || !name || !fan1 || !fan2 || !sourceUrl) return null;
  const careers = [
    ...new Set(
      (row.career_directions ?? [])
        .map(link => String(link?.careers?.slug ?? ''))
        .filter(Boolean),
    ),
  ];
  const priority = (row.career_directions ?? []).reduce(
    (max, link) => Math.max(max, Number(link?.priority ?? 0) || 0),
    0,
  );
  return {
    code,
    name,
    group: row.group_name ? String(row.group_name) : null,
    degreeLevel: row.degree_level ? String(row.degree_level) : 'bakalavr',
    fan1,
    fan2,
    fan1Key: row.fan1_key ? String(row.fan1_key) : null,
    fan2Key: row.fan2_key ? String(row.fan2_key) : null,
    note: row.fan_note ? String(row.fan_note) : null,
    sourceRow: Number.isFinite(Number(row.source_row)) && row.source_row != null ? Number(row.source_row) : null,
    sourceUrl,
    sourceYear: row.source_year ? String(row.source_year) : null,
    verification: asVerification(row.verification_status),
    careers,
    priority,
  };
}

export async function loadDirectionCatalog(): Promise<DirectionCatalog> {
  const fallback = (notice: string): DirectionCatalog => ({
    list: STUDY_DIRECTIONS.map(fromSeed),
    source: 'static',
    notice,
  });

  if (!isSupabaseConfigured) {
    return fallback(tr("Ma'lumot bazasi ulanmagan — statik yo'nalishlar ro'yxati ko'rsatilmoqda."));
  }
  try {
    const { data: rows, error } = await supabase
      .from('study_directions')
      .select(DIRECTION_SELECT)
      .eq('is_active', true)
      .order('code')
      .limit(400);
    if (error || !rows?.length) {
      return fallback(
        error
          ? tr("Yo'nalishlar o'qilmadi — statik nusxa ko'rsatilmoqda.")
          : tr("Bazada hozircha yo'nalish yo'q — statik nusxa ko'rsatilmoqda."),
      );
    }
    const list = (rows as DirectionRow[])
      .map(mapRow)
      .filter((d): d is StudyDirection => d !== null && d.careers.length > 0);
    if (!list.length) return fallback(tr("Bazada kasbga bog'langan yo'nalish topilmadi."));
    return { list, source: 'db', notice: null };
  } catch {
    return fallback(tr("Yo'nalishlar yuklanmadi — statik nusxa ko'rsatilmoqda."));
  }
}

/** Kasb slugi bo'yicha yo'nalishlar: avval `priority`, keyin nom tartibida. */
export function directionsForCareer(list: StudyDirection[], slug: string): StudyDirection[] {
  return list
    .filter(d => d.careers.includes(slug))
    .sort((a, b) => b.priority - a.priority || a.name.localeCompare(b.name, 'uz'));
}

/** Fan-1/Fan-2 bo'yicha biriktirish — qaysi fanga qancha yo'nalish to'g'ri keladi. */
export function subjectFrequency(list: StudyDirection[]): { subject: string; count: number }[] {
  const map = new Map<string, number>();
  list.forEach(d => {
    [d.fan1, d.fan2].forEach(f => {
      const name = f.trim();
      if (!name) return;
      map.set(name, (map.get(name) ?? 0) + 1);
    });
  });
  return [...map.entries()]
    .map(([subject, count]) => ({ subject, count }))
    .sort((a, b) => b.count - a.count || a.subject.localeCompare(b.subject, 'uz'));
}
