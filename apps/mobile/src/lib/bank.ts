import { orderedQuestions, TOTAL_QUESTIONS, type QuestionDef } from '@/data/assessmentBank';
import { BANK_CATEGORIES, mapBankRows, type QuestionRow } from '@/lib/assessmentBankMapper';
import { tr } from '@/i18n';
import { fetchAssessmentBank } from './api';

/**
 * Web `src/lib/assessmentSource.ts` bilan bir xil qoida: baza — yagona
 * ma'lumot manbai, lekin bank yetishmasa soxta natija chiqmasligi uchun
 * kod ichidagi statik bankka qaytamiz va sababini ochiq aytamiz.
 */
export interface MobileBank {
  questions: QuestionDef[];
  source: 'db' | 'static';
  notice: string | null;
}

function fallback(notice: string): MobileBank {
  return { questions: orderedQuestions(), source: 'static', notice };
}

let cached: Promise<MobileBank> | null = null;

export function loadMobileBank(force = false): Promise<MobileBank> {
  if (!cached || force) cached = build();
  return cached;
}

async function build(): Promise<MobileBank> {
  let rows: unknown[];
  try {
    rows = await fetchAssessmentBank();
  } catch {
    return fallback(tr('Server javob bermadi — statik savollar banki ishlatilmoqda.'));
  }
  if (!rows.length) return fallback(tr("Bazada faol savol yo'q — statik bank ishlatilmoqda."));

  const { questions, rejected } = mapBankRows(rows as QuestionRow[]);
  if (rejected.length > 0) {
    return fallback(
      tr(
        "{n} ta savol to'liq emas (turi yoki variantlari yetishmaydi: {codes}) — xato ball chiqmasligi uchun statik bank ishlatilmoqda.",
        { n: rejected.length, codes: rejected.slice(0, 4).join(', ') },
      ),
    );
  }
  const emptySections = BANK_CATEGORIES.filter(cat => !questions.some(q => q.category === cat)).length;
  if (emptySections > 0 || questions.length < TOTAL_QUESTIONS) {
    return fallback(
      emptySections > 0
        ? tr("Bazadagi bankda {n} ta bo'lim bo'sh — to'liq statik bank ishlatilmoqda.", { n: emptySections })
        : tr(
            "Bazada {count} ta savol bor, statik bankda {total} ta — tanlangan bank natijani o'zgartiradi, shuning uchun statik bank ishlatilmoqda.",
            { count: questions.length, total: TOTAL_QUESTIONS },
          ),
    );
  }
  return { questions, source: 'db', notice: null };
}
