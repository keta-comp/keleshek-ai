/**
 * Mentorlar ro'yxati holati.
 *
 * Yozuvlar faqat Supabase'dan (`public_profiles` + `teacher_profiles`) olinadi:
 * backend sozlanmagan yoki so'rov xato berganida bo'sh ro'yxat va ochiq
 * e'lang saqlanadi — sahifalar soxta mentor chiqarmaydi.
 */
import { create } from 'zustand';
import { formatMoney, formatNumber, tr } from '../i18n';
import {
  fetchMentorDirectory,
  mentorMatches,
  type MentorDirectoryEntry,
} from '../lib/teacherDirectory';

export type MentorDirectoryStatus = 'idle' | 'loading' | 'ready' | 'unconfigured' | 'error' | 'partial';

export interface MentorDirectoryState {
  items: MentorDirectoryEntry[];
  status: MentorDirectoryStatus;
  notice: string | null;
  loaded: boolean;
  loading: boolean;
  load: (force?: boolean) => Promise<void>;
  dismissNotice: () => void;
}

export const useMentorDirectory = create<MentorDirectoryState>((set, get) => ({
  items: [],
  status: 'idle',
  notice: null,
  loaded: false,
  loading: false,

  load: async force => {
    if (get().loading || (get().loaded && !force)) return;
    set({ loading: true });
    const result = await fetchMentorDirectory();
    set({
      items: result.mentors,
      status: result.reason === 'ok' ? 'ready' : result.reason,
      notice: result.notice,
      loaded: true,
      loading: false,
    });
  },

  dismissNotice: () => set({ notice: null }),
}));

export function matchMentors(
  entries: MentorDirectoryEntry[],
  needles: string[],
  limit: number
): MentorDirectoryEntry[] {
  const terms = needles.map(t => t.trim()).filter(Boolean);
  if (!terms.length) return entries.slice(0, limit);
  const matched = entries.filter(entry => terms.some(term => mentorMatches(entry, term)));
  return matched.length ? matched.slice(0, limit) : entries.slice(0, limit);
}

export function mentorRatingLabel(entry: MentorDirectoryEntry): string {
  if (entry.rating === null) return tr('baholanmagan');
  return entry.reviewCount > 0
    ? tr('{rating} ({count} sharh)', { rating: entry.rating.toFixed(1), count: entry.reviewCount })
    : entry.rating.toFixed(1);
}

export function mentorPriceLabel(entry: MentorDirectoryEntry): string {
  if (entry.hourlyRate === null) return tr("narx ko'rsatilmagan");
  return formatMoney(entry.hourlyRate, { suffix: tr("so'm/soat") });
}

export function mentorExperienceLabel(entry: MentorDirectoryEntry): string {
  return entry.experienceYears === null
    ? tr("tajriba ko'rsatilmagan")
    : tr('{years} yil tajriba', { years: entry.experienceYears });
}

export function mentorInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() ?? '')
    .join('');
}

/** Mentor bilan bevosita bog'lanish jadvali yo'q — shuning uchun haqiqiy amal: tanlangan matnni nusxalash. */
export function mentorShareText(entry: MentorDirectoryEntry, baseUrl: string): string {
  const lines = [entry.name];
  const role = entry.position ?? entry.headline ?? entry.specialty;
  if (role) lines.push(role);
  if (entry.university) lines.push(entry.university);
  if (entry.experienceYears !== null) lines.push(tr('{years} yil tajriba', { years: entry.experienceYears }));
  if (entry.rating !== null)
    lines.push(tr('Baho: {rating} ({count} sharh)', { rating: entry.rating.toFixed(1), count: entry.reviewCount }));
  if (entry.hourlyRate !== null) lines.push(tr("Narx: {rate} so'm/soat", { rate: formatNumber(entry.hourlyRate) }));
  lines.push(`${baseUrl}/mentorlar`);
  return lines.join('\n');
}

export type { MentorDirectoryEntry };
