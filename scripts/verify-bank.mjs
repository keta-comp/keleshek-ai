/**
 * Savollar banki sinxronligi: `npm run verify:bank`
 *
 * Ilova bankni ma'lumot bazasidan o'qiydi (`src/lib/assessmentSource.ts`),
 * statik `src/data/assessmentBank.ts` esa fallback. Fallback ishga tushganda
 * ballar boshqa og'irliklardan hisoblanadi — shuning uchun ikkala tomondagi
 * *ball tuzilmasi* bir xil bo'lishi kerak.
 *
 * Bu skript ilovaning o'z mapper'ini chaqiradi (`assessmentBankMapper.ts`da
 * `supabase` importi yo'q, shuning uchun Node'da ishlaydi): tekshiruv boshqa
 * mantiq yozsa, u sinab bo'lmaydigan narsani sinagan bo'lardi.
 *
 * Matn farqi xato hisoblanmaydi — administrator tahriri bazada yashaydi va
 * o'quvchi uni ko'radi. Faqat og'irlik/tuzilma farqi natijani o'zgartiradi.
 *
 * Ishga tushirish: lokal stack yoniq bo'lishi kerak (`npm run db:up`).
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const secret = JSON.parse(readFileSync(join(root, 'local-stack/dev-secret.json'), 'utf8'));
const BASE = process.env.KELESHEK_STACK_URL ?? 'http://127.0.0.1:54321';

const { orderedQuestions } = await import(pathToFileURL(join(root, 'src/data/assessmentBank.ts')).href);
const { mapBankRows, questionFingerprint, inCategoryOrder } = await import(
  pathToFileURL(join(root, 'src/lib/assessmentBankMapper.ts')).href
);

const SELECT =
  'code, category, prompt, help_text, question_type, min_select, max_select, scale_config, order_index, is_required, show_if, assessment_options(value_key, label, icon, domain_weights, career_weights, order_index, is_active)';
const res = await fetch(
  `${BASE}/rest/v1/assessment_questions?select=${encodeURIComponent(SELECT)}&is_active=eq.true&order=order_index.asc&limit=400`,
  { headers: { apikey: secret.anonKey, Authorization: `Bearer ${secret.anonKey}` } },
);
if (!res.ok) {
  console.error(`Baza javob bermadi: ${res.status} ${(await res.text()).slice(0, 200)}`);
  process.exit(1);
}
const rows = await res.json();

const { questions: dbBank, rejected } = mapBankRows(rows);
const staticBank = inCategoryOrder(orderedQuestions());

let failures = 0;
let warnings = 0;
const fail = (label, detail) => { failures += 1; console.log(`FAIL  ${label} — ${detail}`); };
const warn = (label, detail) => { warnings += 1; console.log(`WARN  ${label} — ${detail}`); };

if (rejected.length > 0) fail('mapper rad etqan savollar', `${rejected.length}: ${rejected.slice(0, 6).join(', ')} — ilova bu holda statik bankka qaytadi`);

// Regres: `max_select = null` → 0 bo'lib o'tsa interfeys «ko'pi bilan 0 ta»
// deb ko'p tanlovli savolni butunlay yopib qo'yadi.
const zeroCapped = dbBank.filter(q => q.maxSelect === 0 || q.minSelect === 0);
if (zeroCapped.length > 0) fail('nollik chegara', zeroCapped.map(q => q.code).join(', '));

const dbByCode = new Map(dbBank.map(q => [q.code, q]));
const staticByCode = new Map(staticBank.map(q => [q.code, q]));

const missing = staticBank.filter(q => !dbByCode.has(q.code)).map(q => q.code);
const extra = dbBank.filter(q => !staticByCode.has(q.code)).map(q => q.code);
if (missing.length) fail('bazada yoʻq savollar', `${missing.length}: ${missing.slice(0, 6).join(', ')}`);
if (extra.length) warn('bazada yangi savollar', `${extra.length}: ${extra.slice(0, 6).join(', ')} — statik fallback bu savolni bilmaydi`);

let textDiff = 0;
for (const q of staticBank) {
  const other = dbByCode.get(q.code);
  if (!other) continue;
  const a = questionFingerprint(q);
  const b = questionFingerprint(other);
  if (a !== b) {
    fail(`${q.code}: ball tuzilmasi farqi`, `statik ${a}\n      baza  ${b}`);
  }
  if (String(other.text).trim() !== String(q.text).trim()) textDiff += 1;
}

const dbOrder = dbBank.map(q => q.code).join(' ');
const staticOrder = staticBank.map(q => q.code).join(' ');
if (dbOrder !== staticOrder) {
  const firstDiff = dbBank.findIndex((q, i) => q.code !== staticBank[i]?.code);
  warn(
    'savollar tartibi',
    `${firstDiff}-oʻrinda: baza ${dbBank[firstDiff]?.code ?? '—'} / statik ${staticBank[firstDiff]?.code ?? '—'} — resume qilingan test boshqa savolga tushadi`,
  );
}

if (textDiff > 0) warn('matn farqi', `${textDiff} ta savol bazada tahrirlangan — oʻquvchi baza matnini koʻradi, fallbackda statik matn qoladi.`);

// Shoxlanish: bazadagi `show_if` ham sinchi bo'lishi shart — aks holda
// o'quvchiga ko'rsatilmaydigan savol maxrajga kiradi yoki teskarisi.
const { branchIssues, branchOrderIssues } = await import(
  pathToFileURL(join(root, 'src/lib/adaptiveBank.ts')).href
);
const bIssues = [...branchIssues(dbBank), ...branchOrderIssues(dbBank)];
if (bIssues.length) fail('bazadagi shox shartlari', bIssues.slice(0, 4).join(' | '));
const dbBranches = dbBank.filter(q => q.followUp?.length).length;
const staticBranches = staticBank.filter(q => q.followUp?.length).length;
if (dbBranches !== staticBranches) {
  fail('shoxlar soni', `baza ${dbBranches} / statik ${staticBranches} — show_if qatorlari tushirilmagan`);
} else {
  console.log(`Shoxlar: ${dbBranches} ta savol javoblarga bogʻliq holda ochiladi.`);
}

console.log(`\nSolishtirildi: ${staticBank.length} statik / ${dbBank.length} bazadan oʻqilgan / ${rows.length} faol qator.`);
if (failures === 0 && warnings === 0) console.log('Bank sinxron: ogʻirliklar, tuzilma va tartib bir xil.');
console.log(failures === 0 ? '\nOK — ballar ikkala manbada ham bir xil chiqadi.' : `\n${failures} ta xato — fallback ishlatilganda natija boshqacha boʻladi.`);
process.exit(failures === 0 ? 0 : 1);
