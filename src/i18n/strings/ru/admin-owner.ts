/**
 * "admin-owner" — тексты консоли владельца (ru).
 * Ключ = узбекский оригинал, значение — русский перевод.
 */
export const adminOwner: Record<string, string> = {
  'Bu konsol sizning hisobingiz uchun yopiq.': 'Эта консоль для вашего аккаунта закрыта.',
  'Kerak: 1) hisobda super_admin roli boʻlsin; 2) „owner_console_accounts“ roʻyxati boʻsh boʻlsin yoki sizning id shu yerda tursin. Roʻyxatni faqat kirish huquqi bor hisob oʻzgartira oladi.':
    'Нужно: 1) на аккаунте роль super_admin; 2) список „owner_console_accounts“ пуст или ваш id есть в нём. Менять список может только аккаунт с доступом.',
  'Bazada tekshirish (SQL editor, service_role):': 'Проверить в базе (SQL editor, service_role):',
  'Huquqni qayta tekshirish': 'Проверить права заново',
  'Bu yerda yozilgan har bir oʻzgarish bekor qilinmaydi.': 'Каждое изменение здесь не отменяется.',
  'Oʻchirish tashqi kalitlar orqali boshqa yozuvlarni ham olib ketishi mumkin (cascade). Shuning uchun avval „Qatorlar“ sonini koʻrib, keyin yozing — interfeys sizga „ha, oʻchirin“ deb iltimos qilmaydi.':
    'Удаление может унести связанные записи по внешним ключам (cascade). Поэтому сначала посмотрите число „Строки“, потом пишите — интерфейс не будет уговаривать „да, удалите“.',
  'Jadvallar': 'Таблицы',
  'RLS’dan tashqarida oʻqiladigan public jadvallari — „rows“ soni bazadan olingan haqiqiy hisob.':
    'Публичные таблицы, читаемые вне RLS — число „rows“ взято из базы, это реальный подсчёт.',
  'Jadval nomi...': 'Имя таблицы...',
  'Jadvallar oʻqilmadi:': 'Таблицы не прочитаны:',
  'Mos jadval topilmadi.': 'Подходящая таблица не найдена.',
  'himoyalangan': 'защищена',
  'Maʼlumotlar': 'Данные',
  'Chapdagi roʻyxatdan bir jadvalni tanlang.': 'Выберите таблицу в списке слева.',
  '{total} qator / {cols} ustun · kalit: {pk}': '{total} строк / {cols} столбцов · ключ: {pk}',
  'Qator qoʻshish': 'Добавить строку',
  'CSV': 'CSV',
  'Biror ustundagi matn...': 'Текст в любом столбце...',
  'Kalit boʻyicha': 'По ключу',
  'Kamayish': 'По убыванию',
  'Qidirish': 'Найти',
  'Mos qator topilmadi.': 'Подходящих строк не найдено.',
  'Jadval boʻsh.': 'Таблица пуста.',
  'Bitta ustunli asosiy kalit yoʻq — qatorni shu yerdan boshqarib boʻlmaydi.':
    'Нет первичного ключа из одного столбца — управлять строкой отсюда нельзя.',
  'Bu jadvalni konsoldan oʻchirish mumkin emas.': 'Эту таблицу нельзя очищать из консоли.',
  'Qatorni oʻchirish': 'Удалить строку',
  'Bu jadvalda bitta ustunli asosiy kalit yoʻq, shuning uchun qator tahrirlash/oʻchirish oʻchirilgan.':
    'В этой таблице нет одноколоночного первичного ключа, поэтому правка/удаление строки выключены.',
  'Yozildi: {table}.{field}': 'Записано: {table}.{field}',
  'Qator qoʻshildi: {table}': 'Строка добавлена: {table}',
  '{table} jadvalidagi {id} qatori butunlay oʻchiriladi. Tashqi kalitlar orqali bogʻlangan yozuvlar ham ketishi mumkin.':
    'Строка {id} из таблицы {table} будет удалена полностью. Связанные по внешним ключам записи тоже могут уйти.',
  'Oʻchirildi: {id}.': 'Удалено: {id}.',
  'Ustunni tanlang.': 'Выберите столбец.',
  'Obyekt/massiv JSON boʻlishi kerak (qavslar va tirqishlarni tekshiring).':
    'Объект/массив должен быть JSON (проверьте скобки и кавычки).',
  '{table} — qatorni tahrirlash': '{table} — правка строки',
  'Yozish': 'Записать',
  'Ustun': 'Столбец',
  'Tanlang...': 'Выберите...',
  'Qiymat': 'Значение',
  'JSON: obyekt yoki massiv': 'JSON: объект или массив',
  'Ha (true)': 'Да (true)',
  'Yoʻq (false)': 'Нет (false)',
  'Ustunni NULL qilish': 'Сделать столбец NULL',
  'Asosiy kalit oʻzgartirilmaydi; jadvalda „updated_at“ ustuni boʻlsa, u avtomatik yangilanadi.':
    'Первичный ключ не меняется; если в таблице есть столбец „updated_at“, он обновится автоматически.',
  'JSON ajratib boʻlmadi — tirqish va vergullarni tekshiring.': 'JSON не разбирается — проверьте кавычки и запятые.',
  'Kamida bitta „ustun: qiymat“ juftligi kerak.': 'Нужна хотя бы одна пара „столбец: значение“.',
  '{table} — yangi qator': '{table} — новая строка',
  'Ustunlar': 'Столбцы',
  'Yozilmagan ustunlar bazadagi defaultini oladi. Defaulti yoʻq va NOT NULL ustun kerak boʻlsa, baza xato bilan rad etadi.':
    'Незаполненные столбцы возьмут default из базы. Если у NOT NULL столбца нет default, база откажет с ошибкой.',
  'Roʻyxat saqlandi: {n} hisob.': 'Список сохранён: {n} аккаунтов.',
  'Roʻyxat boʻshatildi — endi hamma super_admin kira oladi.': 'Список очищен — теперь войдёт любой super_admin.',
  'Konsolga kira oladigan hisoblar': 'Аккаунты с доступом к консоли',
  'Boʻsh roʻyxat = har qanday super_admin. Roʻyxat toʻldirilsa, faqat shu hisoblar kiradi va oʻzini chiqarib tashlash mumkin emas.':
    'Пустой список = любой super_admin. Если список заполнен, входят только эти аккаунты, и удалить себя из него нельзя.',
  'Emailni yashirish': 'Скрыть email',
  'Emailni koʻrsatish': 'Показать email',
  'Hozir roʻyxat boʻsh — birinchi boʻlib saqlagan hisoblar cheklov oʻrnatadi.':
    'Сейчас список пуст — ограничения установят первые сохранённые аккаунты.',
  'Roʻyxatdan olish': 'Убрать из списка',
  'Saqlagandan keyin amallar.': 'Действует после сохранения.',
  'Hisobni ism yoki shahar boʻyicha toping...': 'Найдите аккаунт по имени или городу...',
  'Roʻyxatda': 'В списке',
  'Izoh yozing — qidiruv shundan keyin ochiladi.': 'Начните писать — поиск откроется после этого.',
  'Roʻyxatni saqlash': 'Сохранить список',
  'Soʻnggi owner yozuvlari': 'Последние записи owner',
  'activity_logs — konsoldagi har bir yozuv: kim, qaysi jadval, qaysi qator.':
    'activity_logs — каждая запись из консоли: кто, какая таблица, какая строка.',
  'Konsoldan hali yozilgan emas.': 'Из консоли ещё ничего не записано.',
  'Jadval': 'Таблица',
  'Owner konsoli': 'Owner консоль',
  'Owner konsoli (platforma egasi)': 'Owner консоль (владелец платформы)',
};
