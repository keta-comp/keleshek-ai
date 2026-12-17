import './storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { backendKey, backendUrl } from './env';

const PLACEHOLDER_URL = 'https://placeholder.supabase.co';
const PLACEHOLDER_KEY = 'sb_publishable_placeholder';

/**
 * `detectSessionInUrl: false` — Android/iOS'da sessiyani o'qiladigan manzil
 * yo'q; OAuth qaytishi `auth/callback` sahifasida qo'lda ishlanadi.
 * `autoRefreshToken` alohida ochilmaydi: u faqat ilova oldinda turganda ishlaydi.
 */
export const supabase = createClient(
  backendUrl || PLACEHOLDER_URL,
  backendKey || PLACEHOLDER_KEY,
  {
    auth: {
      storage: globalThis.localStorage,
      autoRefreshToken: false,
      persistSession: true,
      detectSessionInUrl: false,
      flowType: 'pkce',
    },
    global: { headers: { 'x-client-info': 'keleshek-mobile/1.0.0' } },
  },
);

if (Platform.OS !== 'web') {
  AppState.addEventListener('change', state => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
