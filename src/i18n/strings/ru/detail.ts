/**
 * Kasb kartasi (RU) — `src/pages/CareerDetail.tsx` va `Careers.tsx`.
 * Ключ = исходная узбекская строка. Названия профессий не переводятся.
 * Формы множественного числа разделяются символом «|» (1 / 2–4 / 5+).
 */
export const detail: Record<string, string> = {
  "Bunda slug bilan kasb ma'lumot bazasida yo'q ({count} ta faol karta o'qildi). Yangi kasbni administrator panelidagi «Kasblar» bo'limidan qo'shish kerak.":
    'Профессии с таким slug в базе нет (прочитано {count} активная карта). Новую профессию добавляет администратор в разделе «Профессии».|Профессии с таким slug в базе нет (прочитано {count} активные карты). Новую профессию добавляет администратор в разделе «Профессии».|Профессии с таким slug в базе нет (прочитано {count} активных карт). Новую профессию добавляет администратор в разделе «Профессии».',
  "{count} ta kasb bo'yicha ma'lumot, maosh, fanlar va yo'l xaritasi.":
    'Данные о {count} профессии: зарплаты, предметы и маршрут|Данные о {count} профессиях: зарплаты, предметы и маршрут',
  '{skill} bilan ishlash sizga yoqadi': 'Вам нравится работать с {skill}',
  '{subject}ni chuqur bilish muhim': 'Нужно уверенно знать предмет «{subject}»',
  "{category} sohasida uzluksiz o'sib borishga intilasiz": 'Вы стремитесь постоянно расти в сфере «{category}»',
  '{percent}% moslik': '{percent}% совпадения',
  "{years} ta'lim": '{years} год обучения|{years} года обучения|{years} лет обучения',
  'bosqichli reja': 'поэтапный план',
  'reja kiritilmagan': 'план не задан',
  "Quyidagi belgilar sizga to'g'ri kelsa, {career} yo'nalishini jiddiy ko'rib chiqing.":
    'Если признаки ниже вам подходят — внимательно рассмотрите направление «{career}».',
  "{career} ichida eng ko'p tanlanadigan ixtisosliklar.": 'Самые востребованные специализации внутри «{career}».',
  "{career} bo'lish uchun rivojlantirishingiz kerak bo'lgan asosiy qobiliyatlar.":
    'Ключевые навыки, которые нужно развить, чтобы стать специалистом в сфере «{career}».',
  "{career} kasbi uchun maktab va kollej davrida kuchli bilishingiz shart bo'lgan fanlar.":
    'Предметы школы и колледжа, которые нужно знать глубоко для профессии «{career}».',
  '{career} kasbida maosh boshlang\'ich darajadan yuqori lavozimgacha o\'sadi. Quyidagi uchta raqam — kasb uchun keltirilgan maosh oralig\'idan olingan: boshlanish, o\'rtacha va chekka qiymat.':
    'В профессии «{career}» зарплата растёт от начальной позиции до старшей должности. Три числа ниже взяты из указанного для профессии диапазона: старт, среднее и верхняя граница.',
  "{amount} so'm": '{amount} сум',
  'Ushbu kasbga yetib borish uchun {count} ta asosiy bosqich.':
    'Чтобы добраться до этой профессии, нужно пройти {count} основной этап.|Чтобы добраться до этой профессии, нужно пройти {count} основных этапа.|Чтобы добраться до этой профессии, нужно пройти {count} основных этапов.',
  '{career} mutaxassisi ishlay oladigan soha va formatlar.': 'Отрасли и форматы работы, доступные специалисту «{career}».',
  "{career} yo'nalishida amalda ishlayotgan mutaxassislar.": 'Специалисты, которые реально работают в направлении «{career}».',
  '{count} yil tajriba': '{count} год опыта|{count} года опыта|{count} лет опыта',
  '{count} ta': '{count} шт',
};
