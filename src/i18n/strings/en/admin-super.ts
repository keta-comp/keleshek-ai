/**
 * "admin-super" qismi — super-admin bo'limi matnlari (en).
 * Kalit = o'zbekcha asl matn; bo'sh qator interfeysda o'zbekchada qoladi.
 */
export const adminSuper: Record<string, string> = {
  'Bu boʻlim faqat super_admin uchun. Sahifaning ochiq boʻlishi huquq bermaydi: har bir yozuv bazada':
    'This section is for super_admin only. An open page grants nothing: every write is checked on the server via',
  'bilan tekshiriladi.': '— so a request without permission is rejected.',
  'Hozir birorta hisobda super_admin roli yoʻq.': 'No account currently has the super_admin role.',
  'Bu rolni interfeysdan berib boʻlmaydi — uni faqat mavjud super_admin yoki bazaga toʻgʻridan-toʻgʻri SQL yozuv orqali oʻrnatish mumkin. Bir marta: Supabase dashboard → SQL editor (service_role sifatida) va:':
    'This role cannot be granted from the UI — only an existing super_admin or a direct SQL write can set it. Once: Supabase dashboard → SQL editor (as service_role), then:',
  'Keyin shu hisob bilan qayta kiring — panel “Super admin” belgisi bilan ochiladi.':
    'Then sign in again with that account — the panel opens with the “Super admin” badge.',
  'Sizda: super_admin': 'You: super_admin',
  'Sizda: faqat admin': 'You: admin only',
  'Huquqlar xaritasi': 'Permissions map',
  'USTUNLAR BAZADAN OLINADI — `admin_can()` har bir amal uchun alohida javob beradi, shuning uchun bu jadval sizning hisobingizdagi haqiqiy holatni koʻrsatadi.':
    'COLUMNS COME FROM THE DATABASE — `admin_can()` answers per action, so this table shows the real state of your account.',
  'Roʻyxat boʻsh.': 'List is empty.',
  'Mavjud': 'Yes',
  'Yoʻq': 'No',
  'Ruxsat berilgan': 'Allowed',
  'Rad etiladi': 'Denied',
  'Kimda admin huquqi bor': 'Who holds admin rights',
  'Haqiqiy manba — `user_roles` jadvali (`profiles.role` faqat uning aksidir).':
    'The real source is the `user_roles` table (`profiles.role` is only its mirror).',
  'Qayta oʻqish': 'Reload',
  'Rol yozuvlari oʻqilmadi:': 'Role rows were not read:',
  'Hali birorta hisobga admin roli berilmagan.': 'No account has been given the admin role yet.',
  'Hisob': 'Account',
  'Bergan': 'Granted by',
  'Sanasi': 'Date',
  'Bloklangan': 'Blocked',
  'Oʻz rolingizni oʻchira olmaysiz — bu self-privilege-lockoutdan saqlaydi.':
    'You cannot remove your own role — this prevents self lockout.',
  'Yagona super admin rolini olib boʻlmaydi: keyin hech kim qaytara olmaydi.':
    'The only super_admin cannot be revoked: afterwards nobody could restore it.',
  'Rolni olish': 'Revoke role',
  '{name} hisobidan “{role}” roli olinadi. Yozish huquqlari darhol qaytadi — amalni keyin faqat boshqa super_admin qaytara oladi.':
    'The “{role}” role will be removed from {name}. Write rights end immediately — only another super_admin can restore them.',
  'Rolini olish': 'Remove this role',
  'Rol olindi: {name}.': 'Role removed: {name}.',
  'Rol jurnali': 'Role journal',
  '`admin_set_user_role()` har amalni `activity_logs`ga yozadi — kim, kimga, qachon.':
    '`admin_set_user_role()` logs every action into `activity_logs` — who, to whom, when.',
  'Jurnal oʻqilmadi:': 'Journal was not read:',
  'Hali rol berilmagan yoki olinmagan.': 'No roles granted or revoked yet.',
  'Oʻzgarish': 'Change',
  'Berildi': 'Granted',
  'Olindi': 'Revoked',
  'Kim': 'Who',
  'Rol berish': 'Grant a role',
  'Hisobni ism, shahar yoki viloyat boʻyicha toping — email roʻyxatda koʻrsatilmaydi (`profiles`da yoʻq).':
    'Find the account by name, city or region — email is not listed (it is not stored in `profiles`).',
  'Ism, shahar yoki viloyat...': 'Name, city or region...',
  'Mos hisob topilmadi.': 'No matching account.',
  'Izoh yozing — roʻyxat qidiruv bilan ochiladi.': 'Start typing — the list opens with a search.',
  'Hozirgi rol': 'Current role',
  'Shahar': 'City',
  'Ro\'yxatdan': 'Signed up',
  'Beriladigan rol': 'Role to grant',
  '{name} uchun rol: {role}': 'Role for {name}: {role}',
  'Rolni qoʻllash': 'Apply role',
  'Avval roʻyxatdan bir hisobni tanlang.': 'Pick an account from the list first.',
  'Super_admin rolini berish — platformadagi eng katta huquq: hisob bloklash, toʻlovlarni tasdiqlash va boshqa adminlarni oʻchirish shu roldan keyin ochiladi.':
    'Granting super_admin is the platform’s highest privilege: blocking accounts, approving payments and removing other admins open only after it.',
  'Oʻz panelimga oʻtish': 'Go to my dashboard',
  'Panelni koʻrish': 'View panel',
  'Kurs moderatsiyasi': 'Course moderation',
  'Katalog yozuvi': 'Catalog write',
  'Sharh moderatsiyasi': 'Review moderation',
  'Hisobni bloklash/ochish': 'Block or unblock an account',
  'Toʻlovni tasdiqlash': 'Approve a payment',
  'Super-admin': 'Super-admin',
  'Huquq boshqaruvi': 'Permission control',
};
