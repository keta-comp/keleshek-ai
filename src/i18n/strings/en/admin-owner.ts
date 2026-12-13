/**
 * "admin-owner" — owner console strings (en).
 * Key = the Uzbek source text; value = English translation.
 */
export const adminOwner: Record<string, string> = {
  'Bu konsol sizning hisobingiz uchun yopiq.': 'This console is closed for your account.',
  'Kerak: 1) hisobda super_admin roli boʻlsin; 2) „owner_console_accounts“ roʻyxati boʻsh boʻlsin yoki sizning id shu yerda tursin. Roʻyxatni faqat kirish huquqi bor hisob oʻzgartira oladi.':
    'Required: 1) the account has the super_admin role; 2) the „owner_console_accounts“ list is empty or your id is in it. Only an account with access can change the list.',
  'Bazada tekshirish (SQL editor, service_role):': 'Check in the database (SQL editor, service_role):',
  'Huquqni qayta tekshirish': 'Re-check permission',
  'Bu yerda yozilgan har bir oʻzgarish bekor qilinmaydi.': 'Every change written here cannot be undone.',
  'Oʻchirish tashqi kalitlar orqali boshqa yozuvlarni ham olib ketishi mumkin (cascade). Shuning uchun avval „Qatorlar“ sonini koʻrib, keyin yozing — interfeys sizga „ha, oʻchirin“ deb iltimos qilmaydi.':
    'Deleting can also remove related rows through foreign keys (cascade). Check the „rows“ count first, then write — the interface will not beg you to confirm.',
  'Jadvallar': 'Tables',
  'RLS’dan tashqarida oʻqiladigan public jadvallari — „rows“ soni bazadan olingan haqiqiy hisob.':
    'Public tables read outside RLS — the „rows“ number is a real count from the database.',
  'Jadval nomi...': 'Table name...',
  'Jadvallar oʻqilmadi:': 'Tables were not read:',
  'Mos jadval topilmadi.': 'No matching table.',
  'himoyalangan': 'protected',
  'Maʼlumotlar': 'Data',
  'Chapdagi roʻyxatdan bir jadvalni tanlang.': 'Pick a table from the list on the left.',
  '{total} qator / {cols} ustun · kalit: {pk}': '{total} rows / {cols} columns · key: {pk}',
  'Qator qoʻshish': 'Add row',
  'CSV': 'CSV',
  'Biror ustundagi matn...': 'Text in any column...',
  'Kalit boʻyicha': 'By key',
  'Kamayish': 'Descending',
  'Qidirish': 'Search',
  'Mos qator topilmadi.': 'No matching rows.',
  'Jadval boʻsh.': 'The table is empty.',
  'Bitta ustunli asosiy kalit yoʻq — qatorni shu yerdan boshqarib boʻlmaydi.':
    'There is no single-column primary key — rows cannot be managed from here.',
  'Bu jadvalni konsoldan oʻchirish mumkin emas.': 'This table cannot be cleared from the console.',
  'Qatorni oʻchirish': 'Delete row',
  'Bu jadvalda bitta ustunli asosiy kalit yoʻq, shuning uchun qator tahrirlash/oʻchirish oʻchirilgan.':
    'This table has no single-column primary key, so row edit/delete is disabled.',
  'Yozildi: {table}.{field}': 'Written: {table}.{field}',
  'Qator qoʻshildi: {table}': 'Row added: {table}',
  '{table} jadvalidagi {id} qatori butunlay oʻchiriladi. Tashqi kalitlar orqali bogʻlangan yozuvlar ham ketishi mumkin.':
    'Row {id} in {table} is deleted permanently. Rows linked through foreign keys may go with it.',
  'Oʻchirildi: {id}.': 'Deleted: {id}.',
  'Ustunni tanlang.': 'Choose a column.',
  'Obyekt/massiv JSON boʻlishi kerak (qavslar va tirqishlarni tekshiring).':
    'Object/array must be JSON (check brackets and quotes).',
  '{table} — qatorni tahrirlash': '{table} — edit row',
  'Yozish': 'Write',
  'Ustun': 'Column',
  'Tanlang...': 'Select...',
  'Qiymat': 'Value',
  'JSON: obyekt yoki massiv': 'JSON: object or array',
  'Ha (true)': 'Yes (true)',
  'Yoʻq (false)': 'No (false)',
  'Ustunni NULL qilish': 'Set the column to NULL',
  'Asosiy kalit oʻzgartirilmaydi; jadvalda „updated_at“ ustuni boʻlsa, u avtomatik yangilanadi.':
    'The primary key is never changed; if the table has an „updated_at“ column it refreshes automatically.',
  'JSON ajratib boʻlmadi — tirqish va vergullarni tekshiring.': 'JSON could not be parsed — check quotes and commas.',
  'Kamida bitta „ustun: qiymat“ juftligi kerak.': 'At least one „column: value“ pair is required.',
  '{table} — yangi qator': '{table} — new row',
  'Ustunlar': 'Columns',
  'Yozilmagan ustunlar bazadagi defaultini oladi. Defaulti yoʻq va NOT NULL ustun kerak boʻlsa, baza xato bilan rad etadi.':
    'Columns you leave out take their database default. If a NOT NULL column has no default, the database rejects the row.',
  'Roʻyxat saqlandi: {n} hisob.': 'List saved: {n} accounts.',
  'Roʻyxat boʻshatildi — endi hamma super_admin kira oladi.': 'List cleared — now any super_admin can enter.',
  'Konsolga kira oladigan hisoblar': 'Accounts allowed into the console',
  'Boʻsh roʻyxat = har qanday super_admin. Roʻyxat toʻldirilsa, faqat shu hisoblar kiradi va oʻzini chiqarib tashlash mumkin emas.':
    'An empty list = any super_admin. Once filled, only these accounts get in and you cannot remove yourself.',
  'Emailni yashirish': 'Hide email',
  'Emailni koʻrsatish': 'Show email',
  'Hozir roʻyxat boʻsh — birinchi boʻlib saqlagan hisoblar cheklov oʻrnatadi.':
    'The list is empty now — the first saved accounts set the restriction.',
  'Roʻyxatdan olish': 'Remove from list',
  'Saqlagandan keyin amallar.': 'Takes effect after saving.',
  'Hisobni ism yoki shahar boʻyicha toping...': 'Find an account by name or city...',
  'Roʻyxatda': 'In list',
  'Izoh yozing — qidiruv shundan keyin ochiladi.': 'Start typing — search opens after that.',
  'Roʻyxatni saqlash': 'Save list',
  'Soʻnggi owner yozuvlari': 'Recent owner entries',
  'activity_logs — konsoldagi har bir yozuv: kim, qaysi jadval, qaysi qator.':
    'activity_logs — every console write: who, which table, which row.',
  'Konsoldan hali yozilgan emas.': 'Nothing has been written from the console yet.',
  'Jadval': 'Table',
  'Owner konsoli': 'Owner console',
  'Owner konsoli (platforma egasi)': 'Owner console (platform owner)',
};
