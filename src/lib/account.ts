import { supabase } from './supabase';

/**
 * Foydalanuvchining o'zi yuklagan fayllarini o'chiradi.
 *
 * SQL orqali qilib bo'lmaydi: Supabase'dagi `storage.protect_delete()`
 * triggeri `DELETE FROM storage.objects`ni «Direct deletion from storage
 * tables is not allowed» bilan rad etadi. Shuning uchun Storage API.
 *
 * Pathlar `<uid>/…` ko'rinishida saqlanadi: `avatars/<uid>/avatar.jpg`
 * (Settings.tsx) va `videos/<uid>/<courseId>/…` (TeacherDashboard.tsx).
 */
export async function purgeOwnFiles(userId: string) {
  for (const bucket of ['avatars', 'videos']) {
    try {
      const { data } = await supabase.storage.from(bucket).list(userId, { limit: 200 });
      if (!data?.length) continue;
      const paths: string[] = [];
      for (const entry of data) {
        // `id === null` — bu papka, ichida fayllar bor.
        if (!entry.id) {
          const { data: inner } = await supabase
            .storage.from(bucket)
            .list(`${userId}/${entry.name}`, { limit: 200 });
          for (const f of inner ?? []) if (f.id) paths.push(`${userId}/${entry.name}/${f.name}`);
        } else {
          paths.push(`${userId}/${entry.name}`);
        }
      }
      if (paths.length) await supabase.storage.from(bucket).remove(paths);
    } catch {
      // Fayl qolsa ham hisob o'chiriladi: asosiy ma'lumot DB'da, u to'liq ketadi.
    }
  }
}

/**
 * Hisobni butunlay o'chiradi (`delete_account()` RPC — qarang
 * supabase/migrations/20261218120000_account_deletion.sql).
 *
 * Muvaffaqiyatda `null`, aks holda Postgres xato kodi qaytariladi — matn emas,
 * chunki server xabari o'zbekcha yozilgan va interfeysda tarjima qilinmaydi.
 */
export async function deleteAccount(userId: string): Promise<string | null> {
  await purgeOwnFiles(userId);
  const { error } = await supabase.rpc('delete_account');
  if (error) return error.code || 'unknown';
  // Token serverda allaqachon o'chirilgan — tarmoqqa so'rov yubormaymiz.
  await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
  return null;
}
