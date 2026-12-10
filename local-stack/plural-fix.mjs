#!/usr/bin/env node
/**
 * RU/EN kataloglarda son + ot kelishuvini `|` formalari orqali to'g'rilaydi
 * (`src/i18n/translate.ts` `pluralIndex()` shu formalarni tanlaydi).
 * Faqat qiymatni almashtiradi, kalitga tegmaydi.
 *
 * Ishlatish: node local-stack/plural-fix.mjs [--apply]
 */
import fs from 'node:fs';
const APPLY = process.argv.includes('--apply');

// Kalit (kanonik) → yangi qiymat.
const RU = {
  '{n} dars': '{n} урок|{n} урока|{n} уроков',
  '{n} ta dars': '{n} урок|{n} урока|{n} уроков',
  '{n} sharh': '{n} отзыв|{n} отзыва|{n} отзывов',
  '{n} ta sharh': '{n} отзыв|{n} отзыва|{n} отзывов',
  '{n} yil': '{n} год|{n} года|{n} лет',
  '{n} yil tajriba': '{n} год опыта|{n} года опыта|{n} лет опыта',
  '{n} tasdiq': '{n} подтверждение|{n} подтверждения|{n} подтверждений',
  '{n} dastur': '{n} программа|{n} программы|{n} программ',
  '{n} dastur (statik katalog)': '{n} программа|{n} программы|{n} программ (статический каталог)',
  '{n} yo\'nalish': '{n} направление|{n} направления|{n} направлений',
  "{n} yo'l xaritasi": '{n} маршрут|{n} маршрута|{n} маршрутов',
  '{n} ta yo\'nalish': '{n} направление|{n} направления|{n} направлений',
  '{n} universitet katalogi': 'В каталоге {n} университет|В каталоге {n} университета|В каталоге {n} университетов',
  '{n} ta savol': '{n} вопрос|{n} вопроса|{n} вопросов',
  '{n} savol': '{n} вопрос|{n} вопроса|{n} вопросов',
  '{n} ta ochiq mentor profili': '{n} открытый профиль наставника|{n} открытых профиля наставника|{n} открытых профилей наставников',
  '{n} ta mentor topildi': '{n} наставник найден|{n} наставника найдено|{n} наставников найдено',
  '+{n} yana': '+{n} ещё|+{n} ещё|+{n} ещё',
  '{n} faol': '{n} активен|{n} активных|{n} активных',
  '{n} ta video yozuvi': '{n} запись видео|{n} записи видео|{n} записей видео',
  '{n} modul': '{n} модуль|{n} модуля|{n} модулей',
  '{n} qaydnomalar': '{n} запись|{n} записи|{n} записей',
  '{n} ta kurs tekshiruvni kutmoqda.':
    '{n} курс ждёт проверки.|{n} курса ждут проверки.|{n} курсов ждут проверки.',
  '{n} ta yozuv — hisobotga kiritilmaydi':
    '{n} запись — в отчёт не входит|{n} записи — в отчёт не входят|{n} записей — в отчёт не входят',
  '{n} ta test yozuv': '{n} тестовая запись|{n} тестовые записи|{n} тестовых записей',
  '{years} yil tajriba': '{years} год опыта|{years} года опыта|{years} лет опыта',
  // Birinchi `{placeholder}` son shaklni hal qiladi: `{stages}` → «этап».
  // `{tasks}` alohida son bo'lgani uchun uni to'g'rilab bo'lmaydi — umumiy shakl qoladi.
  '{stages} bosqich · {tasks} vazifa': '{stages} этап · {tasks} задач|{stages} этапа · {tasks} задач|{stages} этапов · {tasks} задач',
  '{stages} bosqich, {tasks} vazifa. Sanalar taxminiy rejadir.':
    '{stages} этап, {tasks} задач. Даты — предварительный план.|{stages} этапа, {tasks} задач. Даты — предварительный план.|{stages} этапов, {tasks} задач. Даты — предварительный план.',
  "{n} o'quvchi": '{n} ученик|{n} ученика|{n} учеников',
  '{years} yil': '{years} год|{years} года|{years} лет',
  '{skipped} ta javob serverga yuborilmadi — bu savollar bazada faol emas.':
    '{skipped} ответ не отправлен на сервер — эти вопросы не активны в базе.|{skipped} ответа не отправлено на сервер — эти вопросы не активны в базе.|{skipped} ответов не отправлено на сервер — эти вопросы не активны в базе.',
  "{n} ta savol to'liq emas (turi yoki variantlari yetishmaydi: {codes}) — xato ball chiqmasligi uchun statik bank ishlatilmoqda.":
    '{n} вопрос неполный (нет типа или вариантов: {codes}) — используется статическая база, чтобы баллы были верными.|{n} вопроса неполные (нет типа или вариантов: {codes}) — используется статическая база, чтобы баллы были верными.|{n} вопросов неполные (нет типа или вариантов: {codes}) — используется статическая база, чтобы баллы были верными.',
  '{n} ta o\'qituvchi profili hali tasdiqlanmagan. Tasdiqlanmagan profil ommaviy ro\'yxatda “tekshiruv kutilmoqda” belgisi bilan chiqadi.':
    '{n} профиль преподавателя ещё не подтверждён. Неподтверждённый профиль показывается в публичном списке со значком «ожидает проверки».|{n} профиля преподавателей ещё не подтверждены. Неподтверждённый профиль показывается в публичном списке со значком «ожидает проверки».|{n} профилей преподавателей ещё не подтверждены. Неподтверждённый профиль показывается в публичном списке со значком «ожидает проверки».',
};

const EN = {
  '{n} dars': '{n} lesson|{n} lessons',
  '{n} ta dars': '{n} lesson|{n} lessons',
  '{n} sharh': '{n} review|{n} reviews',
  '{n} ta sharh': '{n} review|{n} reviews',
  '{n} yil tajriba': '{n} year of experience|{n} years of experience',
  '{n} dastur': '{n} program|{n} programs',
  '{n} ta yo\'nalish': '{n} program|{n} programs',
  '{n} yo\'nalish': '{n} program|{n} programs',
  '{n} universitet katalogi': '{n} university in the catalog|{n} universities in the catalog',
  '{n} ta savol': '{n} question|{n} questions',
  '{n} savol': '{n} question|{n} questions',
  '{n} tasdiq': '{n} confirmation|{n} confirmations',
  '{n} modul': '{n} module|{n} modules',
  '{n} qaydnomalar': '{n} enrolment|{n} enrolments',
  '{n} ta kurs tekshiruvni kutmoqda.':
    '{n} course is awaiting review.|{n} courses are awaiting review.',
  '{n} ta yozuv — hisobotga kiritilmaydi':
    '{n} record — excluded from the report|{n} records — excluded from the report',
  '{n} ta test yozuv': '{n} test record|{n} test records',
  '{n} yil': '{n} year|{n} years',
  '{years} yil tajriba': '{years} year of experience|{years} years of experience',
  '{n} ta ochiq mentor profili': '{n} open mentor profile|{n} open mentor profiles',
  '{n} ta mentor topildi': '{n} mentor found|{n} mentors found',
  '{stages} bosqich · {tasks} vazifa': '{stages} stage · {tasks} tasks|{stages} stages · {tasks} tasks',
  '{stages} bosqich, {tasks} vazifa. Sanalar taxminiy rejadir.':
    '{stages} stage, {tasks} tasks. Dates are a tentative plan.|{stages} stages, {tasks} tasks. Dates are a tentative plan.',
  // `{count}` bilan boshlanadigan sonli yozmalar ham shu mexanizmga muhtoj.
  "{count} o'quvchi": '{count} student|{count} students',
  '{count} dars': '{count} lesson|{count} lessons',
  '{count} modul': '{count} module|{count} modules',
  '{count} daqiqa': '{count} minute|{count} minutes',
  '{count} ta ochiq dars': '{count} open lesson|{count} open lessons',
  '{count} mos dastur': '{count} matching program|{count} matching programs',
  "{count} ta dars ochiq — yozilmasdan ham ko'rish mumkin.":
    "{count} lesson is open — you can watch it without enrolling.|{count} lessons are open — you can watch them without enrolling.",
  "Bugun {n} ta AI so'rovi qolgan.": "{n} AI request left today.|{n} AI requests left today.",
  '{n} dastur (statik katalog)': '{n} program|{n} programs (static catalog)',
  "{n} ta savol to'liq emas (turi yoki variantlari yetishmaydi: {codes}) — xato ball chiqmasligi uchun statik bank ishlatilmoqda.":
    '{n} question is incomplete (missing type or options: {codes}) — using the static bank so scores stay correct.|{n} questions are incomplete (missing type or options: {codes}) — using the static bank so scores stay correct.',
  '{skipped} ta javob serverga yuborilmadi — bu savollar bazada faol emas.':
    '{skipped} answer was not sent — these questions are inactive in the bank.|{skipped} answers were not sent — these questions are inactive in the bank.',
  '{years} yil': '{years} year|{years} years',
  "Bazadagi bankda {n} ta bo'lim bo'sh — to'liq statik bank ishlatilmoqda.":
    '{n} section is empty in the database bank — the full static bank is used.|{n} sections are empty in the database bank — the full static bank is used.',
  '{stages} bosqich · {name} uchun': '{stages} stage · plan for {name}|{stages} stages · plan for {name}',
  "{n} o'quvchi": '{n} learner|{n} learners',
  '{n} ta o\'qituvchi profili hali tasdiqlanmagan. Tasdiqlanmagan profil ommaviy ro\'yxatda “tekshiruv kutilmoqda” belgisi bilan chiqadi.':
    '{n} teacher profile is still unverified. An unverified profile appears in the public list with a "review pending" badge.|{n} teacher profiles are still unverified. An unverified profile appears in the public list with a "review pending" badge.',
  '{n} ta sozlama tekshiruvi rad etilgan': '{n} setting review rejected|{n} setting reviews rejected',
  '{n} ta tanlama bilan chiqarib tashlandi': '{n} was excluded by preferences|{n} were excluded by preferences',
  "{n} ta tasdiqlangan to'lov": '{n} verified payment|{n} verified payments',
  "{n} ta to'lov": '{n} payment|{n} payments',
};

const APO = /[\u02BB\u02BC\u2018\u2019`']/g;
const canon = s => s.replace(APO, "'").replace(/\s+/g, ' ').trim();
const unesc = s => s.replace(/\\(.)/g, '$1');
const LINE_RE = /^\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)')\s*:\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^"\\])*)')(,?)\s*$/;
const quote = v => "'" + v.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";

let changed = 0;
for (const [locale, map] of [['ru', RU], ['en', EN]]) {
  const wanted = new Map(Object.entries(map).map(([k, v]) => [canon(k), v]));
  for (const file of fs.readdirSync(`src/i18n/strings/${locale}`)) {
    if (!file.endsWith('.ts') || file === 'index.ts') continue;
    const full = `src/i18n/strings/${locale}/${file}`;
    const lines = fs.readFileSync(full, 'utf8').split('\n');
    let n = 0;
    const out = lines.map(line => {
      const m = line.match(LINE_RE);
      if (!m) return line;
      const key = canon(unesc(m[1] ?? m[2]));
      const value = unesc(m[3] ?? m[4]);
      const next = wanted.get(key);
      if (!next || value === next) return line;
      // Kalit yozuvi (qo'shtirnov turi va escape'lar) o'zgarmaydi — faqat qiymat yoziladi.
      const keyTok = m[1] !== undefined ? `"${m[1]}"` : `'${m[2]}'`;
      n += 1;
      return `  ${keyTok}: ${quote(next)}${m[5]}`;
    });
    if (n) {
      changed += n;
      console.log(`${locale}/${file}: ${n} ta ko'plik shakli kiritildi`);
      if (APPLY) fs.writeFileSync(full, out.join('\n'));
    }
  }
}
console.log(`${APPLY ? 'qollanildi' : 'tekshiruv (yozilmadi)'}: ${changed} qiymat`);
