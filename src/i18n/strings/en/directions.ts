/**
 * Rasmiy o'qish yo'nalishlari bloki (EN) — `Results.tsx`, `CareerDetail.tsx`,
 * `ResultReveal.tsx`, `directionSource.ts`. Kalit = asl o'zbekcha qator.
 */
export const directions: Record<string, string> = {
  "2-qadam · Yo'nalishlar": 'Step 2 · Study directions',
  "Qaysi rasmiy yo'nalishga topshirish kerak": 'Which official direction to apply for',
  "8 xonali kod va kirish fanlari — qabul qoidasi jadvalidan olingan, manba ko'rsatilgan.":
    'The 8-digit code and entry subjects come from the admission rules table; the source is shown.',
  "Bu kasb uchun rasmiy yo'nalish hali bog'lanmagan — ro'yxat to'ldirilmoqda.":
    'No official direction is linked to this career yet — the list is being filled in.',
  "3-qadam · O'quv yurtlari": 'Step 3 · Universities',
  '4-qadam · Fanlar': 'Step 4 · Subjects',
  '5-qadam · Tayyorgarlik': 'Step 5 · Preparation',
  'manba tekshirilmoqda': 'source under review',
  'Fan 1': 'Subject 1',
  'Fan 2': 'Subject 2',
  'Manba · {year}': 'Source · {year}',
  "Bu kasb uchun rasmiy yo'nalish kodlari hali kiritilmagan. Katalog bo'limidan yo'nalish qidiring — biz ro'yxatni rasmiy manbalardan to'ldiramiz.":
    'Official direction codes for this career are not entered yet. Search directions in the Catalog section — we keep filling the list from official sources.',
  "Bu kasb uchun yo'nalish kodlari hali kiritilmagan — ro'yxat rasmiy manbalardan to'ldirilmoqda.":
    'Direction codes for this career are not entered yet — the list is being filled from official sources.',
  "Ma'lumot bazasi ulanmagan — statik yo'nalishlar ro'yxati ko'rsatilmoqda.":
    'Database not connected — showing the static list of directions.',
  "Yo'nalishlar o'qilmadi — statik nusxa ko'rsatilmoqda.":
    'Directions could not be read — showing the static copy.',
  "Bazada hozircha yo'nalish yo'q — statik nusxa ko'rsatilmoqda.":
    'No directions in the database yet — showing the static copy.',
  "Bazada kasbga bog'langan yo'nalish topilmadi.": 'No directions linked to this career were found in the database.',
  "Yo'nalishlar yuklanmadi — statik nusxa ko'rsatilmoqda.":
    'Directions failed to load — showing the static copy.',
  "Rasmiy o'qish yo'nalishlari": 'Official study directions',
  '8 xonali kod va kirish fanlari — qabul qoidasi jadvalidan olingan.':
    'The 8-digit code and entry subjects come from the admission rules table.',
  'Bazadagi rasmiy tasnif': 'Official classification from the database',
  'Statik nusxa — baza ulangach yangilanadi': 'Static copy — updates once the database is connected',
  'Fanlar qabul qoidasi jadvalidagi Fan-1 / Fan-2. Qoraqalpoqistondagi muassasalarda «Ona tili» fani Qoraqalpoq tili hisoblanadi; kod va fanlarni hujjat topshirishdan oldin manbada qayta tekshiring.':
    'These are Subject-1 / Subject-2 from the admission rules table. In Karakalpakstan institutions the "Native language" subject is Karakalpak; re-check the code and subjects in the source before submitting documents.',
  "Yo'nalishlar yuklanmoqda": 'Loading study directions',
  'Qaysi kodga, qaysi ikki fandan topshiriladi?': 'Which code, and which two subjects do you sit?',
  'Katalog — milliy tasnifdagi 8 xonali yoʻnalish kodlari va ulardagi Fan-1 / Fan-2 juftligi. Har qator qabul qoidasi jadvalidagi oʻz qatori raqami bilan keladi; jadvaldan tashqaridagi maʼlumot qoʻshilmagan.':
    'The catalogue lists the 8-digit codes of the national classifier with their Subject-1 / Subject-2 pairs. Every row carries its own line number from the admission rules table; nothing outside that table was added.',
  '{count} ta yoʻnalish': '{count} study directions',
  '{count} ta kirish fani': '{count} entry subjects',
  '{count} ta kasb qamlangan': '{count} careers covered',
  'Kod, nom yoki fan boʻyicha qidiring — masalan 60610400': 'Search by code, name or subject — for example 60610400',
  '{count} ta natija topildi': '{count} results found',
  'filtr boʻyicha': 'matching the filters',
  'Filtrni tozalash': 'Clear filters',
  'Bu shartlar boʻyicha yoʻnalish topilmadi': 'No direction matches these filters',
  'Kodni toʻliq yozib koʻring yoki filtrni boʻshatiling — katalogda {count} ta qator bor.':
    'Type the full code or clear the filters — the catalogue holds {count} rows.',
  'Kasb boʻyicha': 'By career',
  'Fan boʻyicha': 'By subject',
  'Oldingi sahifa': 'Previous page',
  'Keyingi sahifa': 'Next page',
  'Sahifa {page} / {total}': 'Page {page} of {total}',
  'Qanday ishlatish': 'How to use it',
  '1. Kasb testini topshiring — mos kasblar roʻyxati chiqadi.': '1. Take the career test to see the matching careers.',
  '2. Kasbga mos yoʻnalish kodlaridan birini tanlang.': '2. Pick one of the official direction codes for that career.',
  '3. Fan-1 va Fan-2 boʻyicha tayyorlaning — ularning ogʻirligi har xil.': '3. Prepare for Subject-1 and Subject-2 — they are weighted differently.',
  'Bu OTMlar uchun asosiy kirish fani hali belgilanmagan.': 'The main entrance subject for these universities has not been set yet.',
  'Milliy tasnifdagi 8 xonali yo\'nalish kodlari va ulardagi Fan-1 / Fan-2 juftligi — bir joyda.': 'The 8-digit direction codes from the national classifier and their Subject-1 / Subject-2 pairs — in one place.',
  'Kodni to\'liq yozib ko\'ring yoki filtrni bo\'shatiling — katalogda {count} ta yo\'nalish bor.': 'Try typing the full code or clearing the filter — the catalog holds {count} directions.',
  'Qoraqalpoqistondagi muassasalarda «Ona tili» fani Qoraqalpoq tili hisoblanadi.': 'At institutions in Karakalpakstan, the "Native language" subject means the Karakalpak language.',
  'Bu yoʻnalish boʻyicha OTM roʻyxati hali kiritilmagan': 'No university list has been entered for this direction yet.',
  '{count} ta OTM beradi': 'Offered by {count} universities',
  '+{count} yana': '+{count} more',
  '{count} ta yoʻnalishda OTM roʻyxati bor': '{count} directions with a university list',
  'Bu yoʻnalishga tayyorlaydigan kurslar': 'Courses that prepare you for this direction',
  '{count} ta yoʻnalishga kurs topildi': '{count} directions matched to a course',
};
