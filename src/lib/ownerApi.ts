/**
 * Owner konsolining maʼlumot qatlami.
 *
 * Backend: `supabase/migrations/20261213150000_owner_console.sql`. Har bir
 * funksiyaning birinchi qadami `require_admin('owner_console')` — ya'ni bu
 * yerdagi chaqiruv shakli xavfsizlik chegarasi emas, faqat interfeys.
 *
 * Xom SQL bajaradigan funksiya ATILGAN: murakkab so'rov kerak bo'lsa
 * Supabase dashboard → SQL editor (service_role) ishlatiladi.
 */
import { supabase } from './supabase';
import type { Result } from './adminApi';

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<Result<T>> {
  const { data, error } = await supabase.rpc(fn, args as never);
  return { data: (data as T) ?? null, error: error?.message ?? null };
}

export interface OwnerTableRow {
  table: string;
  pk: string | null;
  rows: number;
}

export type OwnerRow = Record<string, unknown>;

export interface OwnerBrowseResult {
  table: string;
  pk: string | null;
  columns: string[];
  rows: OwnerRow[];
  total: number;
  limit: number;
  offset: number;
}

export const ownerTables = () => rpc<OwnerTableRow[]>('owner_tables', {});

export const ownerBrowse = (opts: {
  table: string;
  q?: string;
  order?: string | null;
  desc?: boolean;
  limit?: number;
  offset?: number;
}) =>
  rpc<OwnerBrowseResult>('owner_browse', {
    p_table: opts.table,
    // Argumentlar doim aniq beriladi: yuborilmagan parametr lokal shimda
    // SQL defaultiga tushadi, hostinqda esa xato bo'lishi mumkin.
    p_q: opts.q?.trim() ? opts.q.trim() : null,
    p_order: opts.order ?? null,
    p_desc: !!opts.desc,
    p_limit: opts.limit ?? 25,
    p_offset: opts.offset ?? 0,
  });

/** `value` JSON qiymati bo'ladi: satr, son, massiv, obyekt yoki null. */
export const ownerSetField = (table: string, id: string, field: string, value: unknown) =>
  rpc<OwnerRow>('owner_set_field', { p_table: table, p_id: id, p_field: field, p_value: value ?? null });

export const ownerInsertRow = (table: string, values: OwnerRow) =>
  rpc<OwnerRow>('owner_insert_row', { p_table: table, p_values: values });

export const ownerDeleteRow = (table: string, id: string) =>
  rpc<OwnerRow>('owner_delete_row', { p_table: table, p_id: id });

export const ownerGetAccounts = () => rpc<string[]>('owner_get_accounts', {});

export const ownerSetAccounts = (accounts: string[]) =>
  rpc<string[]>('owner_set_accounts', { p_accounts: accounts });

/** Jadval qatori PK qiymati — bitta ustunli kalit bazada kafolatlangan. */
export const rowIdOf = (row: OwnerRow, pk: string | null): string | null => {
  if (!pk) return null;
  const raw = row[pk];
  return raw === null || raw === undefined ? null : String(raw);
};

/** Ustun qiymatini tahrirlash uchun koʻrinadigan matnga aylantiradi. */
export function cellToText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

/**
 * Matnni ustun turiga qarab JSON qiymatiga aylantiradi. Qaytariq `null`
 * ustunni NULL qilishni bildiradi (ayniqcha `emptyMeansNull` yoqilganda).
 */
export function textToValue(text: string, current: unknown, emptyMeansNull: boolean): unknown {
  if (!text.trim() && emptyMeansNull) return null;
  if (typeof current === 'boolean') {
    return /^(true|1|ha|yes)$/i.test(text.trim()) ? true : /^(false|0|yoʻq|yoq|no)$/i.test(text.trim()) ? false : null;
  }
  if (typeof current === 'number') return Number(text);
  if (current !== null && typeof current === 'object') {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }
  return text;
}
