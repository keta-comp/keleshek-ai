/**
 * "admin-owner" qismi — owner konsoli mátinleri (kaa).
 * Kalit = ózbeksha aslı mátin; tarjimada kontent terminleri saqlanadı.
 */
export const adminOwner: Record<string, string> = {
  'Bu konsol sizning hisobingiz uchun yopiq.': 'Bul konsol siziń tanıwıńız ushın jabıq.',
  'Kerak: 1) hisobda super_admin roli boʻlsin; 2) „owner_console_accounts“ roʻyxati boʻsh boʻlsin yoki sizning id shu yerda tursin. Roʻyxatni faqat kirish huquqi bor hisob oʻzgartira oladi.':
    'Kerek: 1) tanıwda super_admin roli bolsın; 2) „owner_console_accounts“ dizimi bos bolsın yamasa siziń id sol jerde turıwı kerek. Dizimdi tek kiriw huqıqı bar tanıw ózgerte aladı.',
  'Bazada tekshirish (SQL editor, service_role):': 'Bazada tekseriw (SQL editor, service_role):',
  'Huquqni qayta tekshirish': 'Huqıqtı qayta tekseriw',
  'Bu yerda yozilgan har bir oʻzgarish bekor qilinmaydi.': 'Bul jerde jazılǵan hár bir ózgeris biykar etilmeydi.',
  'Oʻchirish tashqi kalitlar orqali boshqa yozuvlarni ham olib ketishi mumkin (cascade). Shuning uchun avval „Qatorlar“ sonini koʻrib, keyin yozing — interfeys sizga „ha, oʻchirin“ deb iltimos qilmaydi.':
    'Óshiriw sırtqı kalitler arqalı basqa jazbalardı da alıp ketiwi múmkin (cascade). Sonlıqtan aldın „Qatarlar“ sanın kóriń, sońınan jazıń — interfeys sizden „ha, óshiriń“ dep ótinenbeydi.',
  'Jadvallar': 'Kesteler',
  'RLS’dan tashqarida oʻqiladigan public jadvallari — „rows“ soni bazadan olingan haqiqiy hisob.':
    'RLS-den sırt oqılatuǵın public kesteleri — „rows“ sanı bazadan alınǵan haqıyqıy esap.',
  'Jadval nomi...': 'Kește atı...',
  'Jadvallar oʻqilmadi:': 'Kesteler oqılmadı:',
  'Mos jadval topilmadi.': 'Sáykes kește tabılmadı.',
  'himoyalangan': 'qorǵalǵan',
  'Maʼlumotlar': 'Maǵlıwmatlar',
  'Chapdagi roʻyxatdan bir jadvalni tanlang.': 'Sol táreptegi dizimnen bir kesteni tańlań.',
  '{total} qator / {cols} ustun · kalit: {pk}': '{total} qatar / {cols} baǵan · kalit: {pk}',
  'Qator qoʻshish': 'Qatar qosıw',
  'CSV': 'CSV',
  'Biror ustundagi matn...': 'Birer baǵandagı mátin...',
  'Kalit boʻyicha': 'Kalit boyınsha',
  'Kamayish': 'Kemeyiw',
  'Qidirish': 'Izlew',
  'Mos qator topilmadi.': 'Sáykes qatar tabılmadı.',
  'Jadval boʻsh.': 'Kește bos.',
  'Bitta ustunli asosiy kalit yoʻq — qatorni shu yerdan boshqarib boʻlmaydi.':
    'Bir baǵanlı tiykarǵı kalit joq — qatardı bul jerden basqarıp bolmaydı.',
  'Bu jadvalni konsoldan oʻchirish mumkin emas.': 'Bul kesteni konsoldan óshiriw múmkin emes.',
  'Qatorni oʻchirish': 'Qatardı óshiriw',
  'Bu jadvalda bitta ustunli asosiy kalit yoʻq, shuning uchun qator tahrirlash/oʻchirish oʻchirilgan.':
    'Bul kestede bir baǵanlı tiykarǵı kalit joq, sonlıqtan qatar óńlew/óshiriw basılǵan.',
  'Yozildi: {table}.{field}': 'Jazıldı: {table}.{field}',
  'Qator qoʻshildi: {table}': 'Qatar qosıldı: {table}',
  '{table} jadvalidagi {id} qatori butunlay oʻchiriladi. Tashqi kalitlar orqali bogʻlangan yozuvlar ham ketishi mumkin.':
    '{table} kestesindeki {id} qatarı túbegeği menen óshiriledi. Sırtqı kalitler arqalı baylanısqan jazbalar da ketiwi múmkin.',
  'Oʻchirildi: {id}.': 'Óshirildi: {id}.',
  'Ustunni tanlang.': 'Baǵandı tańlań.',
  'Obyekt/massiv JSON boʻlishi kerak (qavslar va tirqishlarni tekshiring).':
    'Obyekt/massiv JSON bolıwı kerek (jaqsı hám tıtnıslardı tekseriń).',
  '{table} — qatorni tahrirlash': '{table} — qatardı óńlew',
  'Yozish': 'Jazıw',
  'Ustun': 'Baǵan',
  'Tanlang...': 'Tańlań...',
  'Qiymat': 'Qádir',
  'JSON: obyekt yoki massiv': 'JSON: obyekt yamasa massiv',
  'Ha (true)': 'Awa (true)',
  'Yoʻq (false)': 'Joq (false)',
  'Ustunni NULL qilish': 'Baǵandı NULL etiw',
  'Asosiy kalit oʻzgartirilmaydi; jadvalda „updated_at“ ustuni boʻlsa, u avtomatik yangilanadi.':
    'Tiykarǵı kalit ózgertilmeydi; kestesinde „updated_at“ baǵanı bolsa, ol avtomatik jańalanadı.',
  'JSON ajratib boʻlmadi — tirqish va vergullarni tekshiring.': 'JSON ajıratıp bolmadı — tıtnıs hám útgir nokatlardı tekseriń.',
  'Kamida bitta „ustun: qiymat“ juftligi kerak.': 'Kemde bir „baǵan: qádir“ juflıǵı kerek.',
  '{table} — yangi qator': '{table} — jańa qatar',
  'Ustunlar': 'Baǵanlar',
  'Yozilmagan ustunlar bazadagi defaultini oladi. Defaulti yoʻq va NOT NULL ustun kerak boʻlsa, baza xato bilan rad etadi.':
    'Jazılmaǵan baǵanlar bazadaǵı defaultın aladı. Defaultı joq hám NOT NULL baǵan kerek bolsa, baza xata menen rad etedi.',
  'Roʻyxat saqlandi: {n} hisob.': 'Dizim saqlandı: {n} tanıw.',
  'Roʻyxat boʻshatildi — endi hamma super_admin kira oladi.': 'Dizim bosatıldı — endi barlıq super_admin kire aladı.',
  'Konsolga kira oladigan hisoblar': 'Konsolǵa kire alatuǵın tanıwlar',
  'Boʻsh roʻyxat = har qanday super_admin. Roʻyxat toʻldirilsa, faqat shu hisoblar kiradi va oʻzini chiqarib tashlash mumkin emas.':
    'Bos dizim = hár qanday super_admin. Dizim tolırilsa, tek sol tanıwlar kiredi hám ózin shıǵarıp tastaw múmkin emes.',
  'Emailni yashirish': 'Emaildi jasırıw',
  'Emailni koʻrsatish': 'Emaildi kórsetiw',
  'Hozir roʻyxat boʻsh — birinchi boʻlib saqlagan hisoblar cheklov oʻrnatadi.':
    'Házirshe dizim bos — birinshi saqlaǵan tanıwlar sheklew ornatadı.',
  'Roʻyxatdan olish': 'Dizimnen alıw',
  'Saqlagandan keyin amallar.': 'Saqlaǵannan keyin iske kiredi.',
  'Hisobni ism yoki shahar boʻyicha toping...': 'Tanıwdı atı yamasa qala boyınsha tabıń...',
  'Roʻyxatda': 'Dizimde',
  'Izoh yozing — qidiruv shundan keyin ochiladi.': 'Yazıwdı baslań — izlew sonnan keyin ashıladı.',
  'Roʻyxatni saqlash': 'Dizimdi saqlaw',
  'Soʻnggi owner yozuvlari': 'Sońǵı owner jazbaları',
  'activity_logs — konsoldagi har bir yozuv: kim, qaysi jadval, qaysi qator.':
    'activity_logs — konsoldaǵı hár bir jazba: kim, qaysı keste, qaysı qatar.',
  'Konsoldan hali yozilgan emas.': 'Konsoldan házirsha jazılmaǵan.',
  'Jadval': 'Kește',
  'Owner konsoli': 'Owner konsoli',
  'Owner konsoli (platforma egasi)': 'Owner konsoli (platforma iyesi)',
};
