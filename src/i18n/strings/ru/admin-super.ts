/**
 * "admin-super" qismi — super-admin bo'limi matnlari (ru).
 * Kalit = o'zbekcha asl matn; bo'sh qator interfeysda o'zbekchada qoladi.
 */
export const adminSuper: Record<string, string> = {
  'Bu boʻlim faqat super_admin uchun. Sahifaning ochiq boʻlishi huquq bermaydi: har bir yozuv bazada':
    'Этот раздел только для super_admin. Само открытие страницы прав не даёт: каждая запись проверяется на сервере через',
  'bilan tekshiriladi.': '— поэтому запрос без разрешения отклоняется.',
  'Hozir birorta hisobda super_admin roli yoʻq.': 'Сейчас ни у одного аккаунта нет роли super_admin.',
  'Bu rolni interfeysdan berib boʻlmaydi — uni faqat mavjud super_admin yoki bazaga toʻgʻridan-toʻgʻri SQL yozuv orqali oʻrnatish mumkin. Bir marta: Supabase dashboard → SQL editor (service_role sifatida) va:':
    'Эту роль нельзя выдать через интерфейс — её ставит только существующий super_admin или прямая SQL-запись в базу. Один раз: Supabase dashboard → SQL editor (под service_role) и:',
  'Keyin shu hisob bilan qayta kiring — panel “Super admin” belgisi bilan ochiladi.':
    'Затем войдите заново этим аккаунтом — панель откроется с отметкой “Super admin”.',
  'Sizda: super_admin': 'У вас: super_admin',
  'Sizda: faqat admin': 'У вас: только admin',
  'Huquqlar xaritasi': 'Карта прав',
  'USTUNLAR BAZADAN OLINADI — `admin_can()` har bir amal uchun alohida javob beradi, shuning uchun bu jadval sizning hisobingizdagi haqiqiy holatni koʻrsatadi.':
    'СТОЛБЦЫ ВЗЯТЫ ИЗ БАЗЫ — `admin_can()` отвечает для каждого действия отдельно, поэтому таблица показывает реальное состояние вашего аккаунта.',
  'Roʻyxat boʻsh.': 'Список пуст.',
  'Mavjud': 'Есть',
  'Yoʻq': 'Нет',
  'Ruxsat berilgan': 'Разрешено',
  'Rad etiladi': 'Отклоняется',
  'Kimda admin huquqi bor': 'У кого есть права админа',
  'Haqiqiy manba — `user_roles` jadvali (`profiles.role` faqat uning aksidir).':
    'Реальный источник — таблица `user_roles` (`profiles.role` лишь её зеркало).',
  'Qayta oʻqish': 'Перечитать',
  'Rol yozuvlari oʻqilmadi:': 'Записи ролей не прочитаны:',
  'Hali birorta hisobga admin roli berilmagan.': 'Пока ни одному аккаунту не выдана роль admin.',
  'Hisob': 'Аккаунт',
  'Bergan': 'Кем выдана',
  'Sanasi': 'Дата',
  'Bloklangan': 'Заблокирован',
  'Oʻz rolingizni oʻchira olmaysiz — bu self-privilege-lockoutdan saqlaydi.':
    'Свою роль удалить нельзя — это защита от самоличной потери доступа.',
  'Yagona super admin rolini olib boʻlmaydi: keyin hech kim qaytara olmaydi.':
    'Единственного super_admin снять нельзя: потом никто не вернёт роль.',
  'Rolni olish': 'Снять роль',
  '{name} hisobidan “{role}” roli olinadi. Yozish huquqlari darhol qaytadi — amalni keyin faqat boshqa super_admin qaytara oladi.':
    'С аккаунта {name} будет снята роль “{role}”. Права на запись исчезнут сразу — вернуть их сможет только другой super_admin.',
  'Rolini olish': 'Снять эту роль',
  'Rol olindi: {name}.': 'Роль снята: {name}.',
  'Rol jurnali': 'Журнал ролей',
  '`admin_set_user_role()` har amalni `activity_logs`ga yozadi — kim, kimga, qachon.':
    '`admin_set_user_role()` пишет каждое действие в `activity_logs` — кто, кому, когда.',
  'Jurnal oʻqilmadi:': 'Журнал не прочитан:',
  'Hali rol berilmagan yoki olinmagan.': 'Пока роли не выдавались и не снимались.',
  'Oʻzgarish': 'Изменение',
  'Berildi': 'Выдана',
  'Olindi': 'Снята',
  'Kim': 'Кто',
  'Rol berish': 'Выдать роль',
  'Hisobni ism, shahar yoki viloyat boʻyicha toping — email roʻyxatda koʻrsatilmaydi (`profiles`da yoʻq).':
    'Найдите аккаунт по имени, городу или области — email в списке не показывается (его нет в `profiles`).',
  'Ism, shahar yoki viloyat...': 'Имя, город или область...',
  'Mos hisob topilmadi.': 'Подходящих аккаунтов не найдено.',
  'Izoh yozing — roʻyxat qidiruv bilan ochiladi.': 'Начните вводить — список открывается по поиску.',
  'Hozirgi rol': 'Текущая роль',
  'Shahar': 'Город',
  'Ro\'yxatdan': 'Регистрация',
  'Beriladigan rol': 'Роль для выдачи',
  '{name} uchun rol: {role}': 'Роль для {name}: {role}',
  'Rolni qoʻllash': 'Применить роль',
  'Avval roʻyxatdan bir hisobni tanlang.': 'Сначала выберите аккаунт в списке.',
  'Super_admin rolini berish — platformadagi eng katta huquq: hisob bloklash, toʻlovlarni tasdiqlash va boshqa adminlarni oʻchirish shu roldan keyin ochiladi.':
    'Выдать super_admin — самая большая привилегия платформы: блокировка аккаунтов, подтверждение платежей и удаление других админов открываются только после неё.',
  'Oʻz panelimga oʻtish': 'Перейти в мою панель',
  'Panelni koʻrish': 'Просмотр панели',
  'Kurs moderatsiyasi': 'Модерация курсов',
  'Katalog yozuvi': 'Запись в каталоге',
  'Sharh moderatsiyasi': 'Модерация отзывов',
  'Hisobni bloklash/ochish': 'Блокировка и разблокировка аккаунта',
  'Toʻlovni tasdiqlash': 'Подтверждение платежа',
  'Super-admin': 'Супер-админ',
  'Huquq boshqaruvi': 'Управление правами',
};
