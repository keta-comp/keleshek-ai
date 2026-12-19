/**
 * Rasmiy o'qish yo'nalishlari bloki (RU) — `Results.tsx`, `CareerDetail.tsx`,
 * `ResultReveal.tsx`, `directionSource.ts`. Ключ = исходная узбекская строка.
 */
export const directions: Record<string, string> = {
  "2-qadam · Yo'nalishlar": '2-й шаг · Направления',
  "Qaysi rasmiy yo'nalishga topshirish kerak": 'На какое официальное направление подавать',
  "8 xonali kod va kirish fanlari — qabul qoidasi jadvalidan olingan, manba ko'rsatilgan.":
    '8-значный код и вступительные предметы взяты из таблицы правил приёма, источник указан.',
  "Bu kasb uchun rasmiy yo'nalish hali bog'lanmagan — ro'yxat to'ldirilmoqda.":
    'Для этой профессии официальное направление пока не привязано — список дополняется.',
  "3-qadam · O'quv yurtlari": '3-й шаг · Учебные заведения',
  '4-qadam · Fanlar': '4-й шаг · Предметы',
  '5-qadam · Tayyorgarlik': '5-й шаг · Подготовка',
  'manba tekshirilmoqda': 'источник проверяется',
  'Fan 1': 'Предмет 1',
  'Fan 2': 'Предмет 2',
  'Manba · {year}': 'Источник · {year}',
  "Bu kasb uchun rasmiy yo'nalish kodlari hali kiritilmagan. Katalog bo'limidan yo'nalish qidiring — biz ro'yxatni rasmiy manbalardan to'ldiramiz.":
    'Коды официальных направлений для этой профессии ещё не внесены. Поищите направление в разделе «Каталог» — мы пополняем список из официальных источников.',
  "Bu kasb uchun yo'nalish kodlari hali kiritilmagan — ro'yxat rasmiy manbalardan to'ldirilmoqda.":
    'Коды направлений для этой профессии ещё не внесены — список пополняется из официальных источников.',
  "Ma'lumot bazasi ulanmagan — statik yo'nalishlar ro'yxati ko'rsatilmoqda.":
    'База данных не подключена — показан статический список направлений.',
  "Yo'nalishlar o'qilmadi — statik nusxa ko'rsatilmoqda.":
    'Направления не считались — показана статическая копия.',
  "Bazada hozircha yo'nalish yo'q — statik nusxa ko'rsatilmoqda.":
    'В базе пока нет направлений — показана статическая копия.',
  "Bazada kasbga bog'langan yo'nalish topilmadi.": 'В базе не найдено направлений, привязанных к профессии.',
  "Yo'nalishlar yuklanmadi — statik nusxa ko'rsatilmoqda.":
    'Направления не загрузились — показана статическая копия.',
  "Rasmiy o'qish yo'nalishlari": 'Официальные направления обучения',
  '8 xonali kod va kirish fanlari — qabul qoidasi jadvalidan olingan.':
    '8-значный код и вступительные предметы взяты из таблицы правил приёма.',
  'Bazadagi rasmiy tasnif': 'Официальная классификация из базы',
  'Statik nusxa — baza ulangach yangilanadi': 'Статическая копия — обновится после подключения базы',
  'Fanlar qabul qoidasi jadvalidagi Fan-1 / Fan-2. Qoraqalpoqistondagi muassasalarda «Ona tili» fani Qoraqalpoq tili hisoblanadi; kod va fanlarni hujjat topshirishdan oldin manbada qayta tekshiring.':
    'Это Предмет-1 / Предмет-2 из таблицы правил приёма. В учреждениях Каракалпакстана предмет «Родной язык» — каракалпакский язык; проверяйте код и предметы в источнике перед подачей документов.',
  "Yo'nalishlar yuklanmoqda": 'Загружаем направления',
  'Qaysi kodga, qaysi ikki fandan topshiriladi?': 'На какой код и по каким двум предметам подавать?',
  'Katalog — milliy tasnifdagi 8 xonali yoʻnalish kodlari va ulardagi Fan-1 / Fan-2 juftligi. Har qator qabul qoidasi jadvalidagi oʻz qatori raqami bilan keladi; jadvaldan tashqaridagi maʼlumot qoʻshilmagan.':
    'Каталог — это 8-значные коды национальной классификации и пары предметов Fan-1 / Fan-2 к ним. Каждая строка приходит со своим номером в таблице правил приёма; данных вне таблицы здесь нет.',
  '{count} ta yoʻnalish': '{count} направлений',
  '{count} ta kirish fani': '{count} вступительных предметов',
  '{count} ta kasb qamlangan': '{count} профессий охвачено',
  'Kod, nom yoki fan boʻyicha qidiring — masalan 60610400': 'Ищите по коду, названию или предмету — например 60610400',
  '{count} ta natija topildi': 'Найдено: {count}',
  'filtr boʻyicha': 'по фильтру',
  'Filtrni tozalash': 'Сбросить фильтр',
  'Bu shartlar boʻyicha yoʻnalish topilmadi': 'По этим условиям направление не найдено',
  'Kodni toʻliq yozib koʻring yoki filtrni boʻshatiling — katalogda {count} ta qator bor.':
    'Введите код полностью или сбросьте фильтр — в каталоге {count} строк.',
  'Kasb boʻyicha': 'По профессии',
  'Fan boʻyicha': 'По предмету',
  'Oldingi sahifa': 'Предыдущая страница',
  'Keyingi sahifa': 'Следующая страница',
  'Sahifa {page} / {total}': 'Страница {page} из {total}',
  'Qanday ishlatish': 'Как пользоваться',
  '1. Kasb testini topshiring — mos kasblar roʻyxati chiqadi.': '1. Пройдите тест на профессию — покажем подходящие направления.',
  '2. Kasbga mos yoʻnalish kodlaridan birini tanlang.': '2. Выберите один из официальных кодов этой профессии.',
  '3. Fan-1 va Fan-2 boʻyicha tayyorlaning — ularning ogʻirligi har xil.':
    '3. Готовьтесь к Fan-1 и Fan-2 — их вес в баллах разный.',

  // Bo'sh qolgan kalitlar (i18n-merge --check + .cache/i18n-missing-ru.json).
  "Bu kasb uchun rasmiy yo'nalish kodlari hali kiritilmagan.": 'Коды официальных направлений для этой профессии ещё не внесены.',
  "Bu kasb uchun hali birorta OTM bog'lanmagan.": 'К этой профессии пока не привязан ни один вуз.',
  'Bu OTMlar uchun asosiy kirish fani hali belgilanmagan.': 'Для этих вузов основной вступительный предмет пока не определён.',
  "Bu kasb uchun muhim fan deb belgilangan": 'отмечен как важный предмет для этой профессии',
  'Bu kasb uchun fanlar hali kiritilmagan.': 'Предметы для этой профессии ещё не внесены.',
  "Ba'zi fanlar bo'yicha hozircha kurs yo'q.": 'По некоторым предметам курсов пока нет.',
  'Bu fanlar bo\'yicha hozircha ochiq kurs yo\'q.': 'По этим предметам открытых курсов пока нет.',
  "Bu kasb uchun universitet ro'yxati hali kiritilmagan.": 'Список университетов для этой профессии ещё не внесён.',
  "Bu kasb uchun ma'lumot kiritilmagan.": 'Для этой профессии данные не внесены.',
  'Katalogdagi mos muassasalar.': 'Подходящие вузы из каталога.',
  "Bu kasb bo'yicha muassasa topilmadi — «Universitetlar» sahifasidan yo'nalishlar bo'yicha qidirib ko'ring.":
    'По этой профессии вузов не нашлось — попробуйте поиск по направлениям на странице «Университеты».',
  "Kasbga mos 8 xonali yo'nalish kodlari va kirish fanlari.":
    '8-значные коды направлений, подходящих профессии, и вступительные предметы.',
  "Bu kasb uchun yo'nalish kodlari topilmadi.": 'Коды направлений для этой профессии не найдены.',
  "Milliy tasnifdagi 8 xonali yo'nalish kodlari va ulardagi Fan-1 / Fan-2 juftligi — bir joyda.":
    '8-значные коды направлений из национальной классификации и пары Fan-1 / Fan-2 к ним — в одном месте.',
  "Kodni to'liq yozib ko'ring yoki filtrni bo'shatiling — katalogda {count} ta yo'nalish bor.":
    'Введите код полностью или сбросьте фильтр — в каталоге {count} направлений.',
  'Qoraqalpoqistondagi muassasalarda «Ona tili» fani Qoraqalpoq tili hisoblanadi.':
    'В учреждениях Каракалпакстана предмет «Родной язык» — каракалпакский язык.',
  'ta OTM': 'вузов',
  "{career} kasbida maosh boshlang'ich darajadan yuqori lavozimgacha o'sadi.":
    'В профессии «{career}» зарплата растёт от начальной должности до старшей.',
  "Bu kasb uchun maosh oralig'i ko'rsatilmagan.": 'Диапазон зарплаты для этой профессии не указан.',
  'deb belgilangan.': '.',
  'Bu yoʻnalish boʻyicha OTM roʻyxati hali kiritilmagan': 'Список вузов по этому направлению пока не внесён.',
  '{count} ta OTM beradi': 'В {count} вузах',
  '+{count} yana': '+{count} ещё',
  '{count} ta yoʻnalishda OTM roʻyxati bor': 'по {count} направлениям есть список вузов',
  'Bu yoʻnalishga tayyorlaydigan kurslar': 'Курсы, которые готовят по этому направлению',
  '{count} ta yoʻnalishga kurs topildi': 'по {count} направлениям подобраны курсы',
};
