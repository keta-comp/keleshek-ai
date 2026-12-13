/**
 * Test savollar bankining manbai.
 *
 * Ikkita manzil bor edi: `Test.tsx` savollarni `src/data/assessmentBank.ts`dan
 * o'qiydi, admin paneli (`QuestionsSection.tsx`) esa `assessment_questions`
 * jadvalini tahrirlaydi. Administrator matnni yoki og'irlikni o'zgartirsa,
 * o'quvchi eski savolni ko'rayotgan edi — tahrir yo'qolgan ish bo'lib qolardi.
 * Endi bank bazadan o'qiladi; statik fayl fallback.
 *
 * Nega butunlay bazaga ko'chirilmadi: `supabase/seed.sql` generatori shu
 * statik bankni o'qiydi, dvigatel versiyasi (`ENGINE_VERSION`) kod bilan
 * birga versiyalanadi. Backend bo'sh yoki buzilgan bo'lsa test yopilmasligi
 * kerak — shuning uchun qaytish holati ochiq aytiladi.
 *
 * Aylantirish mantqi `assessmentBankMapper.ts`da — u yerda `supabase` importi
 * yo'q, shuning uchun `npm run verify:bank` aynan shu kodni Node'da chaqiradi.
 */
import { tr } from '../i18n';
import { orderedQuestions } from '../data/assessmentBank';
import type { QuestionDef } from '../data/assessmentBank';
import { inCategoryOrder, mapBankRows } from './assessmentBankMapper';
import type { QuestionRow } from './assessmentBankMapper';
import { BANK_CATEGORIES } from './assessmentBankMapper';
import { isSupabaseConfigured, supabase } from './supabase';

export type BankSource = 'db' | 'static';

export interface AssessmentBank {
  questions: QuestionDef[];
  source: BankSource;
  /** `source === 'static'` bo'lsa — nega baza ishlamadi. */
  notice: string | null;
}

const BANK_SELECT =
  'code, category, prompt, help_text, question_type, min_select, max_select, scale_config, order_index, is_required, show_if, assessment_options(value_key, label, icon, domain_weights, career_weights, order_index, is_active)';

const STATIC_BANK = () => inCategoryOrder(orderedQuestions());

function fallback(notice: string): AssessmentBank {
  return { questions: STATIC_BANK(), source: 'static', notice };
}

async function fromDb(): Promise<AssessmentBank> {
  const { data, error } = await supabase
    .from('assessment_questions')
    .select(BANK_SELECT)
    .eq('is_active', true)
    .order('order_index', { ascending: true })
    .limit(400);
  if (error) return fallback(tr("Savollar o'qilmadi ({detail}) — statik bank ishlatilmoqda.", { detail: error.message }));
  const rows = (data ?? []) as QuestionRow[];
  if (rows.length === 0) return fallback(tr("Bazada faol savol yo'q — statik bank ishlatilmoqda."));

  const { questions, rejected } = mapBankRows(rows);
  if (rejected.length > 0) {
    return fallback(
      tr(
        "{n} ta savol to'liq emas (turi yoki variantlari yetishmaydi: {codes}) — xato ball chiqmasligi uchun statik bank ishlatilmoqda.",
        { n: rejected.length, codes: rejected.slice(0, 4).join(', ') },
      ),
    );
  }
  const emptySections = BANK_CATEGORIES.filter(cat => !questions.some(q => q.category === cat)).length;
  const staticTotal = orderedQuestions().length;
  if (emptySections > 0 || questions.length < staticTotal) {
    return fallback(
      emptySections > 0
        ? tr("Bazadagi bankda {n} ta bo'lim bo'sh — to'liq statik bank ishlatilmoqda.", { n: emptySections })
        : tr(
            "Bazada {count} ta savol bor, statik bankda {total} ta — tanlangan bank natijani o'zgartiradi, shuning uchun statik bank ishlatilmoqda.",
            { count: questions.length, total: staticTotal },
          ),
    );
  }
  return { questions, source: 'db', notice: null };
}

let cached: Promise<AssessmentBank> | null = null;

/** Bir marta yuklanadi — test davomida bank almashmasligi kerak. */
export function loadAssessmentBank(force = false): Promise<AssessmentBank> {
  if (!force && cached) return cached;
  cached = (async (): Promise<AssessmentBank> => {
    if (!isSupabaseConfigured) {
      return fallback(tr("Ma'lumot bazasi ulanmagan — kod ichidagi statik savollar banki ishlatilmoqda."));
    }
    try {
      return await fromDb();
    } catch {
      return fallback(tr('Server javob bermadi — statik savollar banki ishlatilmoqda.'));
    }
  })();
  return cached;
}

/**
 * Test sahifasi ustidagi manba eslatmasi. Ballar taxmin emas — ular shu
 * bankning og'irliklaridan hisoblanadi, shuning uchun bank manbani ko'rsatish
 * natijaning qaysi versiyadan kelishini ham aytadi.
 */
export function bankProvenance(bank: AssessmentBank | null): string {
  if (!bank) return '';
  if (bank.source === 'db') {
    return tr(
      "Savollar banki ma'lumot bazasidan o'qildi — {count} ta savol. Administrator bankni tahrirlasa, keyingi urinish shu tahrirdan boshlanadi.",
      { count: bank.questions.length },
    );
  }
  return bank.notice ?? tr("Savollar banki kod ichidagi statik fayldan o'qildi.");
}
