/**
 * Yo'nalish (8 xonali tasnif kodi) → uni beruvchi OTMlar.
 *
 * Bazada `university_programs.direction_code` faqat rasmiy manba
 * (data.egov.uz 4-007-0006) bilan tasdiqlangan qatorlarda bor, shuning uchun
 * ro'yxat ham faqat shu bog'lanishdan hisoblanadi — nom bo'yicha taxmin
 * qilinmaydi. Baza ulangmagan yoki migratsiya yo'q bo'lsa `null` qaytadi:
 * «ma'lumot yo'q» bilan «so'rov bajarilmadi» interfeysda bir-biridan ajraladi.
 */
import { isSupabaseConfigured, supabase } from './supabase';

export interface DirectionProvider {
  name: string;
  slug: string | null;
  city: string | null;
}

export interface DirectionProviderEntry {
  /** Bazadagi haqiqiy muassasalar soni — ko'rsatiladigan ro'yxat bilan teng. */
  total: number;
  list: DirectionProvider[];
}

export type DirectionProviderIndex = Map<string, DirectionProviderEntry>;

interface ProviderRow {
  direction_code?: string | null;
  university_count?: number | null;
  universities?: { name?: string | null; slug?: string | null; city?: string | null }[] | null;
}

async function fetchProviders(): Promise<DirectionProviderIndex | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase.rpc('direction_universities', { p_limit: 800 });
    if (error || !Array.isArray(data)) return null;
    const index: DirectionProviderIndex = new Map();
    for (const row of data as ProviderRow[]) {
      const code = String(row?.direction_code ?? '').trim();
      if (!/^\d{8}$/.test(code)) continue;
      const list = (row.universities ?? [])
        .map(u => ({
          name: String(u?.name ?? '').trim(),
          slug: String(u?.slug ?? '').trim() || null,
          city: String(u?.city ?? '').trim() || null,
        }))
        .filter(u => u.name);
      if (!list.length) continue;
      index.set(code, { total: list.length, list });
    }
    return index.size ? index : null;
  } catch {
    return null;
  }
}

/**
 * Bir sahifadan ikkinchisiga o'tganda ro'yxat qayta tortilmaydi: sanaq ~200 KB,
 * javob esa sessiya davomida o'zgarmaydi.
 */
let pending: Promise<DirectionProviderIndex | null> | null = null;

export function loadDirectionProviders(): Promise<DirectionProviderIndex | null> {
  pending ??= fetchProviders();
  return pending;
}
