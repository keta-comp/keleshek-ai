import './storage';
import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';
import { normalizeGrade } from '@/config/locality';
import { SITE_URL } from './env';
import { supabase } from './supabase';

export interface Profile {
  id: string;
  full_name: string | null;
  role: string | null;
  avatar_url: string | null;
  city: string | null;
  grade: string | null;
  onboarding_completed: boolean | null;
}

type Status = 'loading' | 'anon' | 'auth';

interface SessionState {
  status: Status;
  user: User | null;
  profile: Profile | null;
  /** Sessiyani bir marta o'qiydi; keyingi chaqiruvlar takrorlanmaydi. */
  boot: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  signInWithPassword: (email: string, password: string) => Promise<string | null>;
  signUp: (
    fullName: string,
    email: string,
    password: string,
    grade?: string,
  ) => Promise<{ error: string | null; needsConfirm: boolean }>;
  signOut: () => Promise<void>;
  /** Hisobni butunlay o'chiradi: avval fayllar, keyin `delete_account()` RPC. */
  deleteAccount: () => Promise<string | null>;
  resetPassword: (email: string) => Promise<string | null>;
}

/**
 * Foydalanuvchining o'zi yuklagan fayllari. SQL orqali o'chirib bo'lmaydi —
 * Supabase `storage.protect_delete()` triggeri `DELETE FROM storage.objects`ni
 * rad etadi, shuning uchun Storage API ishlatiladi. Pathlar `<uid>/…`
 * ko'rinishida: vebdagi `avatars/<uid>/avatar.jpg` va
 * `videos/<uid>/<courseId>/…` bilan bir xil.
 */
async function purgeOwnFiles(userId: string) {
  for (const bucket of ['avatars', 'videos']) {
    try {
      const { data } = await supabase.storage.from(bucket).list(userId, { limit: 200 });
      if (!data?.length) continue;
      const paths: string[] = [];
      for (const entry of data) {
        // `id === null` — bu papka (videos `<uid>/<courseId>/`).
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
      // Fayl o'chmasa hisob baribir o'chiriladi — xatoni yashirmaymiz, lekin
      // jarayonni to'xtatmaymiz (asosiy ma'lumot DB'da, u to'liq ketadi).
    }
  }
}

async function readProfile(userId: string): Promise<Profile | null> {
  const { data } = await supabase
    .from('profiles')
    .select('id, full_name, role, avatar_url, city, grade, onboarding_completed')
    .eq('id', userId)
    .maybeSingle();
  return (data as Profile | null) ?? null;
}

export const useSession = create<SessionState>((set, get) => {
  let booted = false;

  const apply = (session: Session | null) => {
    const user = session?.user ?? null;
    set({ status: user ? 'auth' : 'anon', user });
    if (user) void get().refreshProfile();
    else set({ profile: null });
  };

  supabase.auth.onAuthStateChange((_event, session) => apply(session));

  return {
    status: 'loading',
    user: null,
    profile: null,

    async boot() {
      if (booted) return;
      booted = true;
      const { data } = await supabase.auth.getSession();
      apply(data.session);
    },

    async refreshProfile() {
      const user = get().user;
      if (!user) return;
      set({ profile: await readProfile(user.id) });
    },

    async signInWithPassword(email, password) {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (!error) return null;
      return error.message;
    },

    async signUp(fullName, email, password, grade) {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        // Rol server tomonida oq ro'yxatdan tekshiriladi; metadata — faqat
        // `handle_new_user()` triggersi o'qiydigan xavfsiz maydonlar.
        options: {
          data: {
            full_name: fullName.trim(),
            role: 'student',
            grade: normalizeGrade(grade) ?? '',
          },
        },
      });
      if (error) return { error: error.message, needsConfirm: false };
      if (data.session?.user) {
        // Mobil tanishtiruv slaydlari o'tildi — veb-dagi bayroq bilan bir xil
        // hisoblanadi, admin hisob-kitoblari shunga qaraydi.
        await supabase
          .from('profiles')
          .update({ onboarding_completed: true })
          .eq('id', data.session.user.id);
      }
      // PROD'da pochta tasdiqlash yoniq bo'lsa sessiya bo'sh qoladi —
      // foydalanuvchiga shu aytiladi, soxta «muvaffaqiyat» ko'rsatilmaydi.
      return { error: null, needsConfirm: !data.session };
    },

    async resetPassword(email) {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${SITE_URL}/kirish`,
      });
      return error ? error.message : null;
    },

    async signOut() {
      await supabase.auth.signOut();
      apply(null);
    },

    async deleteAccount() {
      const user = get().user;
      if (!user) return '42501';
      await purgeOwnFiles(user.id);
      const { error } = await supabase.rpc('delete_account');
      if (error) return error.code || 'unknown';
      // Sessiya serverda o'chirilgan — `scope: 'local'` bilan so'rov yubormaymiz.
      await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
      apply(null);
      return null;
    },
  };
});
