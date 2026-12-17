/**
 * Test bankini DB'da kod bilan sinxronlaydigan migratsiya generatori.
 *
 * seed.sql ON CONFLICT DO NOTHING ishlatadi — ya'ni eski qatorlar yangilanmaydi.
 * Shu sabab PROD bazasida 2026.1 og'irlikli 48 savol qolib, 27 shox savol 2026.2
 * bilan qo'shildi: aralash bank. Bu skript `src/data/assessmentBank.ts`dan
 * ON CONFLICT DO UPDATE migratsiyasini yozadi (bir marta qo'llanadi).
 *
 * Ishlatish: node scripts/generate-bank-sync.mjs
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const OUT = join(root, 'supabase', 'migrations', '20261217210000_assessment_bank_sync_v4.sql');

const { assessmentQuestions, orderedQuestions, ENGINE_VERSION } = await import(
  pathToFileURL(join(root, 'src/data/assessmentBank.ts')).href
);

const q = v => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const n = v => (v === null || v === undefined || Number.isNaN(Number(v)) ? 'null' : String(v));
const json = v => q(JSON.stringify(v ?? {}));

const out = [];
const line = s => out.push(s);

line(`-- ============================================================================
-- Test banki — kod bilan sinxronlash (avtomatik yaratildi, QO'LLMA tahrirlama).
-- Generator: node scripts/generate-bank-sync.mjs
--
-- Nima uchun: seed ON CONFLICT DO NOTHING qiladi, shuning uchun oldin tushgan
-- savollar yangilanib qolmaydi (shu sabab PROD'da aralash engine versiyali
-- bank qolib ketgan edi). Bu fayl koddagi bankni — ${assessmentQuestions.length}
-- savol, engine ${ENGINE_VERSION} — variantlari bilan DO UPDATE qayta yozadi.
--
-- Xavfsizlik: javoblar (assessment_answers) o'chirilmaydi. Bankda qolmagan
-- variantlar faolsizlantiriladi (mapper is_active=false ni olmaysiz qilmaydi).
-- ============================================================================

BEGIN;`);

const codes = assessmentQuestions.map(x => x.code);

for (const question of assessmentQuestions) {
  const idx = codes.indexOf(question.code) + 1;
  line(`
-- ${question.code} · ${question.category} · ${question.type}${question.followUp?.length ? ' · shox' : ''}`);
  line(`INSERT INTO public.assessment_questions (
  code, category, question_type, prompt, help_text, order_index,
  min_select, max_select, scale_config, is_required, is_active, engine_version, show_if
) VALUES (
  ${q(question.code)}, ${q(question.category)}, ${q(question.type)},
  ${q(question.text)}, ${q(question.help ?? null)}, ${idx},
  ${n(question.minSelect ?? (question.type === 'slider' ? 0 : 1))}, ${n(question.maxSelect ?? null)},
  ${json(question.scale ?? {})}, ${question.isRequired ? 'true' : 'false'}, true,
  ${q(ENGINE_VERSION)}, ${question.followUp?.length ? q(JSON.stringify(question.followUp)) : 'null'}
)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  question_type = EXCLUDED.question_type,
  prompt = EXCLUDED.prompt,
  help_text = EXCLUDED.help_text,
  order_index = EXCLUDED.order_index,
  min_select = EXCLUDED.min_select,
  max_select = EXCLUDED.max_select,
  scale_config = EXCLUDED.scale_config,
  is_required = EXCLUDED.is_required,
  is_active = true,
  engine_version = EXCLUDED.engine_version,
  show_if = EXCLUDED.show_if;`);

  if (!question.options?.length) continue;
  line(`WITH target AS (SELECT id FROM public.assessment_questions WHERE code = ${q(question.code)})
UPDATE public.assessment_options o SET is_active = false
  FROM target t
 WHERE o.question_id = t.id
   AND o.value_key <> ALL(ARRAY[${question.options.map(o => q(o.key)).join(', ')}]::text[]);`);
  line(`WITH target AS (SELECT id FROM public.assessment_questions WHERE code = ${q(question.code)})
INSERT INTO public.assessment_options (question_id, value_key, label, icon, domain_weights, career_weights, order_index, is_active)
SELECT t.id, v.key, v.label, v.icon, v.domain_weights::jsonb, v.career_weights::jsonb, v.ord, true
  FROM target t, (VALUES
${question.options
  .map(
    (o, i) =>
      `  (${q(o.key)}, ${q(o.label)}, ${q(o.icon ?? null)}, ${json(o.domains ?? {})}, ${json(o.careers ?? {})}, ${i})`
  )
  .join(',\n')}
) AS v(key, label, icon, domain_weights, career_weights, ord)
ON CONFLICT (question_id, value_key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  domain_weights = EXCLUDED.domain_weights,
  career_weights = EXCLUDED.career_weights,
  order_index = EXCLUDED.order_index,
  is_active = true;`);
}

line(`
-- Tekshiruv: bank to'liq va bitta versiyada bo'lishi kerak.
SELECT engine_version, count(*) AS savol FROM public.assessment_questions
 WHERE code = ANY(ARRAY[${codes.map(q).join(', ')}]::text[]) GROUP BY engine_version;
SELECT count(*) FILTER (WHERE jsonb_typeof(show_if) = 'array') AS shox_savol
  FROM public.assessment_questions;

COMMIT;
`);

writeFileSync(OUT, out.join('\n'), 'utf8');
const optionCount = assessmentQuestions.reduce((s, x) => s + (x.options?.length ?? 0), 0);
const branchCount = assessmentQuestions.filter(x => x.followUp?.length).length;
console.log(
  `${OUT.replace(root + '\\', '')} yozildi: ${orderedQuestions().length} savol, ${optionCount} variant, ${branchCount} shox (engine ${ENGINE_VERSION})`
);
