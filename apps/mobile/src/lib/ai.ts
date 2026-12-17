import { currentLocale, tr } from '@/i18n';
import { backendConfigured } from './env';
import { supabase } from './supabase';
import type { AiRequest, AiResponse } from '@/lib/ai';

export type { AiRequest, AiResponse };

const OFFLINE = 'Internet aloqangizni tekshirib, qayta urinib ko‘ring.';
const NOT_LOGGED_IN = 'AI bilan suhbatlashish uchun tizimga kiring.';
const NO_BACKEND = 'AI yordamchi hozircha ishga tayyor emas — birozdan so‘ng qayta urinib ko‘ring.';

const FAILED: AiResponse = {
  ok: false, text: null, report: null, plan: null, source: null, configured: false,
  code: 'offline', message: null, remaining: null,
};

/**
 * Webdagi `src/lib/ai.ts` bilan bir xil shartnoma: xatolik turlari halol
 * holatga aylantiriladi, javob kelmasa «muvaffaqiyat» taqlid qilinmaydi.
 * Tarif maslahati bu yerda yo'q — PROD'da limit o'chirilgan.
 */
export async function requestAi(body: AiRequest): Promise<AiResponse> {
  if (!backendConfigured) {
    return { ...FAILED, code: 'not_configured', message: tr(NO_BACKEND) };
  }
  try {
    const { data, error } = await supabase.functions.invoke('ai-career-advice', {
      body: { ...body, lang: body.lang ?? currentLocale() },
    });
    const parsed = (data ?? {}) as {
      advice?: string;
      reply?: string;
      report?: Record<string, unknown>;
      plan?: Record<string, unknown>;
      source?: AiResponse['source'];
      configured?: boolean;
      message?: string;
      remaining?: number | null;
      error?: string;
      code?: string;
    };

    if (error) {
      const text = parsed.error || error.message || '';
      if (/429|rate/i.test(text) || parsed.code === 'rate_limited') {
        return {
          ...FAILED, configured: true, code: 'rate_limited', remaining: 0,
          message: parsed.message || tr('Kunlik AI limiti tugadi — ertaga qayta urinib ko‘ring.'),
        };
      }
      if (/401|unauthor/i.test(text) || parsed.code === 'unauthorized') {
        return { ...FAILED, code: 'unauthorized', message: tr(NOT_LOGGED_IN) };
      }
      if (text.includes('Network request failed') || error.name === 'TypeError') {
        return { ...FAILED, message: tr(OFFLINE) };
      }
      return {
        ok: false, text: parsed.advice ?? parsed.reply ?? null, report: parsed.report ?? null,
        plan: parsed.plan ?? null, source: parsed.source ?? null,
        configured: Boolean(parsed.configured), code: parsed.code ?? 'provider_error',
        message: tr('AI javob bera olmadi.'), remaining: parsed.remaining ?? null,
      };
    }

    const text = parsed.advice ?? parsed.reply ?? null;
    return {
      ok: Boolean(text || parsed.report || parsed.plan),
      text,
      report: parsed.report ?? null,
      plan: parsed.plan ?? null,
      source: parsed.source ?? null,
      configured: Boolean(parsed.configured),
      code: parsed.configured ? null : 'not_configured',
      message: parsed.configured ? (parsed.message ?? null) : tr(NO_BACKEND),
      remaining: parsed.remaining ?? null,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : OFFLINE;
    if (message.includes('Network request failed') || message.includes('fetch')) {
      return { ...FAILED, message: tr(OFFLINE) };
    }
    return { ...FAILED, code: 'provider_error', message: tr('AI javob bera olmadi.') };
  }
}
