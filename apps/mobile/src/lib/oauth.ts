import './storage';
import * as WebBrowser from 'expo-web-browser';
import { tr } from '@/i18n';
import { createURL } from 'expo-linking';
import { supabase } from './supabase';

function paramsOf(raw: string): URLSearchParams {
  // OAuth qaytishi `?code=` yoki `#access_token=` ko'rinishida bo'ladi.
  const url = new URL(raw);
  if (url.searchParams.toString()) return url.searchParams;
  return new URLSearchParams(url.hash.replace(/^#/, ''));
}

export interface OAuthResult {
  error: string | null;
  cancelled?: boolean;
}

/** URL'dagi kodni sessiyaga aylantiradi — brauzer qaytishi va sovuq start. */
export async function completeFromUrl(raw: string): Promise<OAuthResult> {
  const params = paramsOf(raw);
  const code = params.get('code');
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    return { error: error ? error.message : null };
  }
  if (params.get('error') || params.get('error_description')) {
    return { error: tr('Google kirish rad etildi.') };
  }
  return { error: tr('Kirish yakunlanmadi — qayta urinib ko‘ring.'), cancelled: true };
}

export async function signInWithGoogle(): Promise<OAuthResult> {
  const redirectTo = createURL('/auth/callback');
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, queryParams: { prompt: 'select_account' } },
  });
  if (error || !data?.url) return { error: error?.message ?? tr('Kirish imkoni bo‘lmadi.') };

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  // X (yopish) tugmasi `dismiss` qaytaradi — `cancel` emas. Ikkalasi ham bekor qilish.
  if (result.type === 'cancel' || result.type === 'dismiss') return { error: null, cancelled: true };
  if (result.type !== 'success' || !result.url) {
    return { error: tr('Brauzer ochilmadi — internetni tekshiring.') };
  }
  return completeFromUrl(result.url);
}
