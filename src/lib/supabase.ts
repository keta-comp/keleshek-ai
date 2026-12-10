import { createClient } from '@supabase/supabase-js';
import { env, isSupabaseConfigured } from '../config/env';

// Sozlanmagan holatda mijoz local Supabase manziliga yo'naltiriladi: xatolar
// tushunarli "connection refused" bo'ladi, noto'g'ri domenda yo'qolgan so'rov emas.
const UNCONFIGURED_URL = 'http://127.0.0.1:54321';
const UNCONFIGURED_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiJ9.unconfigured-client';

export const supabase = createClient(
  isSupabaseConfigured ? env.supabaseUrl : UNCONFIGURED_URL,
  isSupabaseConfigured ? env.supabaseAnonKey : UNCONFIGURED_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

export { isSupabaseConfigured };
