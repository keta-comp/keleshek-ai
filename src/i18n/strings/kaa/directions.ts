/**
 * Rasmiy o'qish yo'nalishlari bloki (Qaraqalpaqsha) — `Results.tsx`,
 * `CareerDetail.tsx`, `ResultReveal.tsx`, `directionSource.ts`.
 * Kalit = asl ó'zbeksha qator.
 */
export const directions: Record<string, string> = {
  "2-qadam · Yo'nalishlar": '2-qádam · Baǵdarlar',
  "Qaysi rasmiy yo'nalishga topshirish kerak": 'Qaysı resmıy baǵdarǵa tapsırıw kerek',
  "8 xonali kod va kirish fanlari — qabul qoidasi jadvalidan olingan, manba ko'rsatilgan.":
    "8 xanalı kod hám kiriw pánleri — qabıl etiw qag'ıdaları kestesinen alınǵan, dástek kórsetilgen.",
  "Bu kasb uchun rasmiy yo'nalish hali bog'lanmagan — ro'yxat to'ldirilmoqda.":
    'Bul kásiip ushın resmıy baǵdar házir baylanıspagan — dizim toltırılmaqta.',
  "3-qadam · O'quv yurtlari": '3-qádam · Oqıw orınları',
  '4-qadam · Fanlar': '4-qádam · Pánler',
  '5-qadam · Tayyorgarlik': '5-qádam · Dárlenneniw',
  'manba tekshirilmoqda': 'dástek tekserilmaqta',
  'Fan 1': 'Pán 1',
  'Fan 2': 'Pán 2',
  'Manba · {year}': 'Dástek · {year}',
  "Bu kasb uchun rasmiy yo'nalish kodlari hali kiritilmagan. Katalog bo'limidan yo'nalish qidiring — biz ro'yxatni rasmiy manbalardan to'ldiramiz.":
    'Bul kásiip ushın resmıy baǵdar kodları házir kiritilmegen. «Katalog» bóliminen baǵdar izlep kiriń — biz dizimdi resmıy dásteklerden toltıramız.',
  "Bu kasb uchun yo'nalish kodlari hali kiritilmagan — ro'yxat rasmiy manbalardan to'ldirilmoqda.":
    'Bul kásiip ushın baǵdar kodları házir kiritilmegen — dizim resmıy dásteklerden toltırılmaqta.',
  "Ma'lumot bazasi ulanmagan — statik yo'nalishlar ro'yxati ko'rsatilmoqda.":
    'Maǵlıwmatlar bazası jalǵanbaǵan — statikalıq baǵdar dizimi kórsetilmaqta.',
  "Yo'nalishlar o'qilmadi — statik nusxa ko'rsatilmoqda.":
    'Baǵdarlar oqılmadı — statikalıq nusqa kórsetilmaqta.',
  "Bazada hozircha yo'nalish yo'q — statik nusxa ko'rsatilmoqda.":
    'Bazada házir baǵdar joq — statikalıq nusqa kórsetilmaqta.',
  "Bazada kasbga bog'langan yo'nalish topilmadi.": 'Bazada kásiipke baylanısqan baǵdar tabılmadı.',
  "Yo'nalishlar yuklanmadi — statik nusxa ko'rsatilmoqda.":
    'Baǵdarlar júklenbdi — statikalıq nusqa kórsetilmaqta.',
  "Rasmiy o'qish yo'nalishlari": 'Resmıy oqıw baǵdarları',
  '8 xonali kod va kirish fanlari — qabul qoidasi jadvalidan olingan.':
    '8 xanalı kod hám kiriw pánleri — qabıl etiw qag\'ıdaları kestesinen alınǵan.',
  'Bazadagi rasmiy tasnif': 'Bazadaǵı resmıy tasnif',
  'Statik nusxa — baza ulangach yangilanadi': 'Statikalıq nusqa — baza jalǵanǵanda jańalanadı',
  'Fanlar qabul qoidasi jadvalidagi Fan-1 / Fan-2. Qoraqalpoqistondagi muassasalarda «Ona tili» fani Qoraqalpoq tili hisoblanadi; kod va fanlarni hujjat topshirishdan oldin manbada qayta tekshiring.':
    'Pánler qabıl etiw qag\'ıdaları kestesindegi Pán-1 / Pán-2. Qaraqalpaqstandaǵı mekemelerde «Ana tili» pán — Qaraqalpaq tili; kod hám pánlerdi hújjet tapsırıwdan aldın dástekte qayta tekseriń.',
  "Yo'nalishlar yuklanmoqda": 'Baǵdarlar júklenbekte',
  'Qaysi kodga, qaysi ikki fandan topshiriladi?': 'Qaysı kodǵa hám qaysı eki pánnen tapsırıladı?',
  'Katalog — milliy tasnifdagi 8 xonali yoʻnalish kodlari va ulardagi Fan-1 / Fan-2 juftligi. Har qator qabul qoidasi jadvalidagi oʻz qatori raqami bilan keladi; jadvaldan tashqaridagi maʼlumot qoʻshilmagan.':
    'Katalog — milliy tasniftegi 8 xanalı baǵdar kodları hám olarǵa Pán-1 / Pán-2 juplıqları. Hár qator óz qatarı nomeri menen keledi; kestedegi maǵlıwmatan tastqarısı qosılmadı.',
  '{count} ta yoʻnalish': '{count} baǵdar',
  '{count} ta kirish fani': '{count} kiriw pán',
  '{count} ta kasb qamlangan': '{count} kásip qamtıldı',
  'Kod, nom yoki fan boʻyicha qidiring — masalan 60610400': 'Kod, atama yaki pán boyısha izleń — məselan 60610400',
  '{count} ta natija topildi': '{count} nátiyje tabıldı',
  'filtr boʻyicha': 'filtr boyısha',
  'Filtrni tozalash': 'Filtrlerni tazalaw',
  'Bu shartlar boʻyicha yoʻnalish topilmadi': 'Bul shártler boyısha baǵdar tabılmadı',
  'Kodni toʻliq yozib koʻring yoki filtrni boʻshatiling — katalogda {count} ta qator bor.':
    'Kodtı tolıq jazıń yaki filtrlerni bosatıń — katalogda {count} qator bar.',
  'Kasb boʻyicha': 'Kásip boyınsha',
  'Fan boʻyicha': 'Pán boyınsha',
  'Oldingi sahifa': 'Aldegi bet',
  'Keyingi sahifa': 'Kezeginshi bet',
  'Sahifa {page} / {total}': '{page}-bet / {total}',
  'Qanday ishlatish': 'Qalay paydalanıw',
  '1. Kasb testini topshiring — mos kasblar roʻyxati chiqadi.': '1. Kásip testin tapsırıń — sáykes kásipler dizimi shıǵadı.',
  '2. Kasbga mos yoʻnalish kodlaridan birini tanlang.': '2. Kásiptiń baǵdar kodlarınan birin tańlań.',
  '3. Fan-1 va Fan-2 boʻyicha tayyorlaning — ularning ogʻirligi har xil.':
    '3. Pán-1 hám Pán-2 boyısha tayarlanıń — olardıń salmaǵı ar túrli.',

  // Kásip kartası: baǵdar kodları, pánler, oqıw orınları — tolmaǵan jaǵdaylar
  "Bu kasb uchun rasmiy yo'nalish kodlari hali kiritilmagan.":
    'Bul kásip ushın resmıy baǵdar kodları házir kiritilmegen.',
  "Bu kasb uchun hali birorta OTM bog'lanmagan.": 'Bul kásip ushın házir birde-bir OTM baylanısqan joq.',
  "Bu OTMlar uchun asosiy kirish fani hali belgilanmagan.":
    'Bul OTMlar ushın tiykarǵı kiriw páni házir belgilengen joq.',
  "Bu kasb uchun muhim fan deb belgilangan": 'Bul kásip ushın áhmiyetli pán dep belgilengen',
  "Bu kasb uchun fanlar hali kiritilmagan.": 'Bul kásip ushın pánler házir kiritilmegen.',
  "Ba'zi fanlar bo'yicha hozircha kurs yo'q.": 'Ayırım pánler boyınsha házirsha kurs joq.',
  "Bu fanlar bo'yicha hozircha ochiq kurs yo'q.": 'Bul pánler boyınsha házirsha ashıq kurs joq.',
  "Bu kasb uchun universitet ro'yxati hali kiritilmagan.":
    'Bul kásip ushın universitet dizimi házir kiritilmegen.',
  "Katalogdagi mos muassasalar.": 'Katalogdaǵı sáykes mekemeler.',
  "Bu kasb bo'yicha muassasa topilmadi — «Universitetlar» sahifasidan yo'nalishlar bo'yicha qidirib ko'ring.":
    'Bul kásip boyınsha mekeme tabılmadı — «Universitetler» betinen baǵdarlar boyınsha izlep kóriń.',
  "Kasbga mos 8 xonali yo'nalish kodlari va kirish fanlari.":
    'Kásipke sáykes 8 xanalı baǵdar kodları hám kiriw pánleri.',
  "Bu kasb uchun yo'nalish kodlari topilmadi.": 'Bul kásip ushın baǵdar kodları tabılmadı.',
  "{career} kasbida maosh boshlang'ich darajadan yuqori lavozimgacha o'sadi.":
    '{career} kásibinde aylıq baslanǵısh dárejedennen joqarı wazıypaǵa shekem ósedi.',
  "Bu kasb uchun maosh oralig'i ko'rsatilmagan.": 'Bul kásip ushın aylıq aralıǵı kórsetilmegen.',
  "deb belgilangan.": 'dep belgilengen.',
  "Milliy tasnifdagi 8 xonali yo'nalish kodlari va ulardagi Fan-1 / Fan-2 juftligi — bir joyda.":
    'Milliy tasniftegi 8 xanalı baǵdar kodları hám olardaǵı Pán-1 / Pán-2 juplıǵı — bir jerde.',
  "Kodni to'liq yozib ko'ring yoki filtrni bo'shatiling — katalogda {count} ta yo'nalish bor.":
    'Kodtı tolıq jazıń yaki filtrdi bosatıń — katalogda {count} baǵdar bar.',
  "Qoraqalpoqistondagi muassasalarda «Ona tili» fani Qoraqalpoq tili hisoblanadi.":
    'Qaraqalpaqstandaǵı mekemelerde «Ana tili» páni — qaraqalpaq tili.',
  "Bu kasb uchun ma'lumot kiritilmagan.": 'Bul kásip ushın maǵlıwmat kiritilmegen.',
  "Filtrlardan foydalanib, kasb natijangizga mos OTMlarni solishtiring.":
    'Filtrlerden paydalanıp, kásip nátiyjeńizge sáykes OTMlardı salıstırıń.',
  'Bu yoʻnalish boʻyicha OTM roʻyxati hali kiritilmagan': 'Bul baǵdar boyınsha OTM dizimi házire kiritilmegen.',
  '{count} ta OTM beradi': '{count} OTM beredi',
  '+{count} yana': '+{count} taǵı',
  '{count} ta yoʻnalishda OTM roʻyxati bor': '{count} baǵdarda OTM dizimi bar',
  'Bu yoʻnalishga tayyorlaydigan kurslar': 'Bul baǵdarǵa tayarlaytuǵın kurslar',
  '{count} ta yoʻnalishga kurs topildi': '{count} baǵdarǵa kurs tabıldı',
};
