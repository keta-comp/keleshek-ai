/**
 * "admin-super" qismi — super-admin bólimi mátinleri (kaa).
 * Kalit = ózbeksha aslı mátin; bos qatar interfeyste ózbekshe qaladı.
 */
export const adminSuper: Record<string, string> = {
  'Bu boʻlim faqat super_admin uchun. Sahifaning ochiq boʻlishi huquq bermaydi: har bir yozuv bazada':
    'Bul bólim tek ǵana super_admin ushın. Bettiń ashıq turıwı huqıq bermeydi: hár bir jazba serverde tekseriledi',
  'bilan tekshiriladi.': '— sonlıqtan ruxsatsız soraw rad etiledi.',
  'Hozir birorta hisobda super_admin roli yoʻq.': 'Házirshe birde-tanıwda super_admin roli joq.',
  'Bu rolni interfeysdan berib boʻlmaydi — uni faqat mavjud super_admin yoki bazaga toʻgʻridan-toʻgʻri SQL yozuv orqali oʻrnatish mumkin. Bir marta: Supabase dashboard → SQL editor (service_role sifatida) va:':
    'Bul roldi interfeystan berip bolmaydı — onı tek bar bolǵan super_admin yamasa bazaǵa túwriden-túwri SQL jazıw arqalı ornatıw múmkin. Bir márte: Supabase dashboard → SQL editor (service_role retinde) hám:',
  'Keyin shu hisob bilan qayta kiring — panel “Super admin” belgisi bilan ochiladi.':
    'Sońınan sol tanıw menen qayta kiriń — panel “Super admin” belgisi menen ashıladı.',
  'Sizda: super_admin': 'Sizde: super_admin',
  'Sizda: faqat admin': 'Sizde: tek ǵana admin',
  'Huquqlar xaritasi': 'Huqıqlar kartası',
  'USTUNLAR BAZADAN OLINADI — `admin_can()` har bir amal uchun alohida javob beradi, shuning uchun bu jadval sizning hisobingizdagi haqiqiy holatni koʻrsatadi.':
    'BAǴANLAR BAZADAN ALINǴAN — `admin_can()` hár bir ámel ushın aldınasha juwap beredi, sonlıqtan bul kestede tanıwıńızdıń haqıyqıy jaǵdayı kórsetiledi.',
  'Roʻyxat boʻsh.': 'Dizim bos.',
  'Mavjud': 'Bar',
  'Yoʻq': 'Joq',
  'Ruxsat berilgan': 'Ruxsat etilgen',
  'Rad etiladi': 'Rad etiledi',
  'Kimda admin huquqi bor': 'Kimde admin huqıqı bar',
  'Haqiqiy manba — `user_roles` jadvali (`profiles.role` faqat uning aksidir).':
    'Haqıyqı derek — `user_roles` kestesi (`profiles.role` tek onıń kúzisi).',
  'Qayta oʻqish': 'Qayta oqıw',
  'Rol yozuvlari oʻqilmadi:': 'Rol jazbaları oqılmadı:',
  'Hali birorta hisobga admin roli berilmagan.': 'Házirshe birde-tanıwǵa admin roli berilmegen.',
  'Hisob': 'Tanıw',
  'Bergan': 'Bergen',
  'Sanasi': 'Sánesi',
  'Bloklangan': 'Bloklanǵan',
  'Oʻz rolingizni oʻchira olmaysiz — bu self-privilege-lockoutdan saqlaydi.':
    'Óz rolingizdi óshire almaydıńız — bul óz-ózingizden huqıqsız qalıwdan saqlaydı.',
  'Yagona super admin rolini olib boʻlmaydi: keyin hech kim qaytara olmaydi.':
    'Jalǵız super admin rolin alıp bolmaydı: keyin eshkim qaytara almaydı.',
  'Rolni olish': 'Roldi alıw',
  '{name} hisobidan “{role}” roli olinadi. Yozish huquqlari darhol qaytadi — amalni keyin faqat boshqa super_admin qaytara oladi.':
    '{name} tanıwınan “{role}” roli alınadı. Jazıw huqıqları birde qaytadı — amaldı keyin tek basqa super_admin qaytara aladı.',
  'Rolini olish': 'Bul roldi alıw',
  'Rol olindi: {name}.': 'Rol alındı: {name}.',
  'Rol jurnali': 'Rol jurnalı',
  '`admin_set_user_role()` har amalni `activity_logs`ga yozadi — kim, kimga, qachon.':
    '`admin_set_user_role()` hár ámeldi `activity_logs`qa jazadı — kim, kime, qashan.',
  'Jurnal oʻqilmadi:': 'Jurnal oqılmadı:',
  'Hali rol berilmagan yoki olinmagan.': 'Házirshe rol berilmegen yamasa alınbaǵan.',
  'Oʻzgarish': 'Ózgeris',
  'Berildi': 'Berildi',
  'Olindi': 'Alındı',
  'Kim': 'Kim',
  'Rol berish': 'Rol beriw',
  'Hisobni ism, shahar yoki viloyat boʻyicha toping — email roʻyxatda koʻrsatilmaydi (`profiles`da yoʻq).':
    'Tanıwdı atı, qala yamasa walıyat boyınsha tabıń — email dizimde kórsetilmeydi (`profiles`da joq).',
  'Ism, shahar yoki viloyat...': 'Atı, qala yamasa walıyat...',
  'Mos hisob topilmadi.': 'Sáykes tanıw tabılmadı.',
  'Izoh yozing — roʻyxat qidiruv bilan ochiladi.': 'Yazıwdı baslań — dizim izlew menen ashıladı.',
  'Hozirgi rol': 'Házirgi rol',
  'Shahar': 'Qala',
  'Ro\'yxatdan': 'Dizimnen ótkeni',
  'Beriladigan rol': 'Beriletugin rol',
  '{name} uchun rol: {role}': '{name} ushın rol: {role}',
  'Rolni qoʻllash': 'Roldi qollanıw',
  'Avval roʻyxatdan bir hisobni tanlang.': 'Aldın dizimnen bir tanıwdi tańlań.',
  'Super_admin rolini berish — platformadagi eng katta huquq: hisob bloklash, toʻlovlarni tasdiqlash va boshqa adminlarni oʻchirish shu roldan keyin ochiladi.':
    'Super_admin rolın beriw — platformadaǵı eń úlken huqıq: tanıwdı bloklaw, tólemdi tastıyıqlaw hám basqa adminlerdi óshiriw sol rolden keyin ashıladı.',
  'Oʻz panelimga oʻtish': 'Óz panelime ótiw',
  'Panelni koʻrish': 'Paneldi kóriw',
  'Kurs moderatsiyasi': 'Kurs moderatsiyası',
  'Katalog yozuvi': 'Katalog jazıwı',
  'Sharh moderatsiyasi': 'Pikirdi moderatsiyası',
  'Hisobni bloklash/ochish': 'Tanıwdı bloklaw hám aşıw',
  'Toʻlovni tasdiqlash': 'Tólemdi tastıyıqlaw',
  'Super-admin': 'Super-admin',
  'Huquq boshqaruvi': 'Huqıqlar basqarıwı',
};
