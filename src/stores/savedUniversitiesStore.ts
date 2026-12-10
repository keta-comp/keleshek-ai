/**
 * Saqlangan universitetlar ro'yxati.
 *
 * Serverda `saved_universities` jadvali bor — lekin statik katalogdagi
 * universitetlar soni (uuid emas) DB'ga yozila olmaydi, shuning uchun
 * bunday yozuvlar faqat brauzerda saqlanadi va holat ochiq aytiladi.
 */
import { create } from 'zustand';
import { tr } from '../i18n';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { CatalogUniversity } from '../lib/universitySource';
import { useAuthStore } from './authStore';
import { bindUserStorage, claimLegacy, userKey } from '../lib/userStorage';

export interface SavedItem {
  id: string;
  name: string;
  city: string;
  savedAt: string;
  /** Yozuv serverda ham mavjudmi. */
  synced: boolean;
}

const STORAGE_KEY = 'keleshek:saved-universities:v1';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readLocal(): SavedItem[] {
  try {
    const raw = localStorage.getItem(userKey(STORAGE_KEY));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocal(items: SavedItem[]) {
  try {
    localStorage.setItem(userKey(STORAGE_KEY), JSON.stringify(items));
  } catch {
    /* yopiq localStorage */
  }
}

async function loadServer(userId: string): Promise<SavedItem[] | null> {
  const { data, error } = await supabase
    .from('saved_universities')
    .select('university_id, created_at, universities(name, city)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error || !data) return null;
  return data.map(row => {
    const uni = row.universities as { name?: string; city?: string } | null;
    return {
      id: row.university_id as string,
      // Bo'sh nom — ma'lumot yo'qligini ko'rsatadi; matnni sahifa tarjima qiladi.
      name: uni?.name ?? '',
      city: uni?.city ?? '',
      savedAt: (row.created_at as string) ?? new Date().toISOString(),
      synced: true,
    };
  });
}

export interface SavedUniversitiesState {
  items: SavedItem[];
  hydrated: boolean;
  notice: string | null;
  hydrate: (force?: boolean) => Promise<void>;
  toggle: (uni: CatalogUniversity) => Promise<void>;
  remove: (id: string) => Promise<void>;
  dismissNotice: () => void;
}

export const useSavedUniversities = create<SavedUniversitiesState>((set, get) => ({
  items: readLocal(),
  hydrated: false,
  notice: null,

  hydrate: async force => {
    if (get().hydrated && !force) return;
    const userId = useAuthStore.getState().user?.id;
    if (userId && isSupabaseConfigured) {
      const server = await loadServer(userId);
      if (server) {
        const localOnly = get().items.filter(i => !UUID_RE.test(i.id));
        const merged = [...server, ...localOnly.filter(l => !server.some(s => s.name === l.name))];
        set({ items: merged, hydrated: true });
        writeLocal(merged);
        return;
      }
      set({ notice: tr('Serverdagi saqlangan ro‘yxat o‘qilmadi — brauzerdagi nusxa ko‘rsatilmoqda.') });
    }
    set({ hydrated: true });
  },

  toggle: async uni => {
    const exists = get().items.some(i => i.id === uni.id);
    if (exists) return get().remove(uni.id);

    const userId = useAuthStore.getState().user?.id;
    const canSync = Boolean(userId) && isSupabaseConfigured && UUID_RE.test(uni.id);

    const item: SavedItem = {
      id: uni.id,
      name: uni.name,
      city: uni.city,
      savedAt: new Date().toISOString(),
      synced: false,
    };
    const next = [item, ...get().items];
    set({ items: next });
    writeLocal(next);

    if (!canSync) {
      set({
        notice: userId
          ? tr('Bu yozuvda server identifikatori yo‘q — ro‘yxat faqat shu brauzerda saqlandi.')
          : tr('Ro‘yxat faqat shu brauzerda saqlandi (tizimga kirmadingiz).'),
      });
      return;
    }

    const { error } = await supabase
      .from('saved_universities')
      .insert({ user_id: userId, university_id: uni.id });
    if (error) {
      set({ notice: tr('Serverga yozib bo‘lmadi — ro‘yxat faqat shu brauzerda saqlandi.') });
      return;
    }
    const synced = next.map(i => (i.id === uni.id ? { ...i, synced: true } : i));
    set({ items: synced, notice: null });
    writeLocal(synced);
  },

  remove: async id => {
    const target = get().items.find(i => i.id === id);
    const next = get().items.filter(i => i.id !== id);
    set({ items: next });
    writeLocal(next);
    const userId = useAuthStore.getState().user?.id;
    if (target?.synced && userId && isSupabaseConfigured && UUID_RE.test(id)) {
      await supabase.from('saved_universities').delete().eq('user_id', userId).eq('university_id', id);
    }
  },

  dismissNotice: () => set({ notice: null }),
}));

/** Hisob almashganda ro'yxat shu foydalanuvchining bo'limiga o'tkaziladi. */
bindUserStorage(() => {
  claimLegacy(STORAGE_KEY);
  useSavedUniversities.setState({ items: readLocal(), hydrated: false, notice: null });
});
