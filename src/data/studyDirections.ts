/**
 * Rasmiy o'qish yo'nalishlari (8 xonali tasnif kodi) va kirish fanlari — statik nusxa.
 *
 * Yagona manba: «Respublika oliy ta'lim muassasalarining ta'lim yo'nalishlari
 * ro'yxati va ularga mos test sinovi (kasbiy (ijodiy) imtihon) topshiriladigan
 * fanlar majmuasi, 2025/2026-o'quv yili qabuli uchun» — gov.uz rasmiy xabari
 * (https://gov.uz/oz/edu/news/view/31634)ga biriktirilgan PDF:
 * https://api-portal.gov.uz/uploads/e0bc5dc4-acc1-10c8-761c-7d2958bd8fba_media_.pdf
 * Ustunlar: T/r | Yo'nalish kodi | Bakalavriat ta'lim yo'nalishlari nomi | 1-fan | 2-fan.
 *
 * Qoidalar:
 * 1) Har qator PDF'dagi t/r bilan keladi — `sourceRow`da shu raqam yozilgan. Kod, nom
 *    yoki fanni esdan yozmang: qator manbada tekshirilmagan bo'lsa kiritilmaydi.
 * 2) PDF matnida harakat belgilari tushirib qoldirilgan («talim», «Ozbek»,
 *    «xojaligi») — nomda o'zbek imlosi tiklangan, fanlar va kod o'zgarmaydi.
 * 3) Bitta 8 xonali kod ostidagi variantlar (masalan 60230100 — 23 til) bazada
 *    bitta qator: tanlangan variant `note`da, asosiy qator esa Qoraqalpoqistonga
 *    eng keraklisi. `code` bazada UNIQUE.
 *
 * Bu fayl `scripts/generate-directions-seed.mjs` orqali migratsiyaga o'tadi.
 */
export interface StudyDirectionSeed {
  /** 8 xonali tasnif kodi, masalan 60610400. */
  code: string;
  name: string;
  /** Yo'nalish guruhisi (tasnifdagi bosh bo'lim), bo'lmasa `null`. */
  group?: string;
  degree?: 'bakalavr' | 'magistr' | 'specialist' | 'boshqa';
  /** Manbadagi 1-fan (30 savol, 3,1 ball). */
  fan1: string;
  /** Manbadagi 2-fan (30 savol, 2,1 ball). */
  fan2: string;
  /** Fanlar majmuasidagi jadval qatori (T/r ustuni) — audit izi, tarjima qilinmaydi. */
  sourceRow?: number;
  /** Izoh — ziddiyat, nom farqi yoki ehtiyot bo'lish kerak joy. */
  note?: string;
  sourceUrl: string;
  /** Qoida yili, masalan '2025'. */
  sourceYear?: string;
  verification?: 'verified' | 'unverified' | 'needs_review';
  careers: string[];
  priority?: number;
}

const PDF = 'https://api-portal.gov.uz/uploads/e0bc5dc4-acc1-10c8-761c-7d2958bd8fba_media_.pdf';
const IJODIY = 'Kasbiy (ijodiy imtihon)';

/** gov.uz fanlar majmuasi qatori — manba, yil va qator raqami shu yerda yig'iladi. */
const row = (
  code: string,
  name: string,
  fan1: string,
  fan2: string,
  line: number,
  careers: string[],
  priority: number,
  note?: string,
): StudyDirectionSeed => ({
  code,
  name,
  fan1,
  fan2,
  sourceRow: line,
  note,
  sourceUrl: PDF,
  sourceYear: '2025',
  verification: 'verified',
  careers,
  priority,
});

export const STUDY_DIRECTIONS: StudyDirectionSeed[] = [
  // ---------------------------------------------------------------- dasturchi
  row('60610400', 'Dasturiy injiniring', 'Matematika', 'Fizika', 105, ['dasturchi'], 20),
  row('60610500', "Sun'iy intellekt", 'Matematika', 'Fizika', 106, ['dasturchi'], 18),
  row('60610200', 'Axborot xavfsizligi', 'Matematika', 'Fizika', 103, ['dasturchi', 'kiberxavfsizlik'], 16),
  row('60611200', 'Kiberxavfsizlik injiniringi', 'Matematika', 'Fizika', 113, ['dasturchi', 'kiberxavfsizlik'], 16),
  row('60610300', 'Kompyuter injiniringi', 'Matematika', 'Fizika', 104, ['dasturchi', 'muhandis'], 14),
  row('60610100', 'Axborot tizimlari va texnologiyalari', 'Matematika', 'Fizika', 102, ['dasturchi'], 12),
  row('60611100', 'Infokommunikatsiya injiniringi', 'Matematika', 'Fizika', 112, ['dasturchi', 'muhandis'], 10),
  row('60540200', 'Amaliy matematika', 'Matematika', 'Fizika', 101, ['dasturchi', 'iqtisodchi', 'o-qituvchi'], 8),
  row('60530600', 'Mexanika va matematik modellashtirish', 'Matematika', 'Fizika', 97, ['dasturchi', 'muhandis'], 6),
  row('60611000', 'Simsiz aloqa va teleradioeshittirish injiniringi', 'Matematika', 'Fizika', 111, ['dasturchi', 'muhandis'], 6),
  row('60610900', 'Radioelektron qurilmalar va tizimlar', 'Matematika', 'Fizika', 110, ['dasturchi', 'muhandis'], 4),
  // ----------------------------------------------------------------- muhandis
  row('60710400', 'Energetika muhandisligi', 'Matematika', 'Fizika', 117, ['muhandis', 'energetik'], 18),
  row('60710500', 'Elektr muhandisligi', 'Fizika', 'Matematika', 118, ['muhandis', 'energetik'], 18,
    'Bu yo\'nalishda 1-fan — Fizika, 2-fan — Matematika.'),
  row('60711000', 'Mexatronika va robototexnika', 'Fizika', 'Matematika', 123, ['muhandis', 'dasturchi'], 16),
  row('60710900', 'Texnologik jarayonlar va ishlab chiqarishni avtomatlashtirish', 'Fizika', 'Matematika', 122, ['muhandis'], 14),
  row('60710700', 'Elektronika va asbobsozlik', 'Fizika', 'Matematika', 120, ['muhandis'], 14),
  row('60712300', 'Mexanika muhandisligi', 'Matematika', 'Fizika', 132, ['muhandis'], 12),
  row('60711400', 'Transport vositalari muhandisligi', 'Matematika', 'Fizika', 127, ['muhandis'], 12,
    '«Avtomobilsozlik» nomi jadvalda alohida yo\'nalish sifatida yo\'q.'),
  row('60610600', 'Telekommunikatsiya texnologiyalari', 'Matematika', 'Fizika', 107, ['muhandis', 'dasturchi'], 10),
  row('60730300', 'Qurilish muhandisligi', 'Matematika', 'Fizika', 153, ['muhandis', 'arxitektor'], 12),
  row('60711500', 'Aviatsiya muhandisligi', 'Fizika', 'Matematika', 128, ['muhandis'], 8),
  row('60711700', 'Aerokosmik texnologiyalar', 'Fizika', 'Matematika', 130, ['muhandis'], 6),
  row('60711600', 'Kosmik texnologiyalar', 'Matematika', 'Fizika', 129, ['muhandis'], 6),
  row('60710600', 'Gidroenergetika', 'Matematika', 'Fizika', 119, ['muhandis', 'energetik'], 8),
  row('60710800', 'Metrologiya va standartlashtirish', 'Fizika', 'Matematika', 121, ['muhandis'], 6),
  row('60711100', 'Biotibbiyot muhandisligi', 'Fizika', 'Matematika', 124, ['muhandis', 'shifokor'], 6),
  row('60711200', 'Metallurgiya muhandisligi', 'Kimyo', 'Matematika', 125, ['muhandis'], 6),
  row('60711300', 'Metallar texnologiyalari', 'Matematika', 'Fizika', 126, ['muhandis'], 5),
  row('60710300', 'Matbaa va qadoqlash muhandisligi', 'Kimyo', 'Matematika', 116, ['muhandis'], 4),
  row('60710100', 'Kimyo muhandisligi', 'Kimyo', 'Matematika', 114, ['muhandis'], 8),
  row('60710200', 'Biotexnologiya', 'Biologiya', 'Kimyo', 115, ['muhandis', 'agronoom'], 6),
  row('60711800', 'Atrof-muhit muhandisligi', 'Kimyo', 'Biologiya', 131, ['muhandis', 'agronoom'], 6),
  row('60720800', 'Konchilik ishi', 'Fizika', 'Matematika', 141, ['muhandis', 'konchi'], 8),
  row('60721100', 'Neft va gaz ishi', 'Fizika', 'Matematika', 144, ['muhandis', 'konchi'], 8),
  row('60720600', 'Neft va neft-gazni qayta ishlash texnologiyasi', 'Kimyo', 'Matematika', 139, ['muhandis', 'konchi'], 6),
  row('60720500', 'Gazni chuqur qayta ishlash texnologiyasi', 'Kimyo', 'Matematika', 138, ['muhandis'], 5),
  row('60720900', 'Foydali qazilma konlari geologiyasi, qidiruv va razvedkasi', 'Fizika', 'Matematika', 142, ['muhandis'], 6),
  row('60721000', 'Gidrogeologiya va muhandislik geologiyasi', 'Fizika', 'Matematika', 143, ['muhandis'], 5),
  row('60721200', 'Konchilik elektr mexanikasi', 'Fizika', 'Matematika', 145, ['muhandis'], 4),
  row('60721300', 'Geologiya-qidiruv ishlari texnikasi va texnologiyasi', 'Matematika', 'Fizika', 146, ['muhandis'], 4),
  row('60721400', 'Noyob va radioaktiv metallar rudalarini qazib olish, qayta ishlash texnikasi va texnologiyasi', 'Kimyo', 'Matematika', 147, ['muhandis'], 3),
  row('60720400', 'Texnologik mashinalar va jihozlar', 'Matematika', 'Fizika', 136, ['muhandis'], 6),
  row('60720300', 'Materialshunoslik', 'Kimyo', 'Matematika', 135, ['muhandis'], 6),
  row('60720700', 'Yengil sanoat muhandisligi', 'Matematika', 'Fizika', 140, ['muhandis', 'dizayner'], 5),
  row('60720100', 'Oziq-ovqat texnologiyasi', 'Kimyo', 'Biologiya', 133, ['muhandis', 'agronoom'], 6),
  row('60720200', 'Parfyumeriya-kosmetika mahsulotlari texnologiyasi', 'Kimyo', 'Biologiya', 134, ['muhandis'], 3),
  row('60721500', 'Geodeziya va geoinformatika', 'Matematika', 'Fizika', 148, ['muhandis', 'arxitektor'], 5),
  row('60721600', 'Kartografiya va masofadan zondlash', 'Matematika', 'Geografiya', 149, ['muhandis', 'agronoom'], 4),
  row('60721700', 'Kadastr', 'Matematika', 'Fizika', 150, ['muhandis', 'arxitektor', 'agronoom'], 4),
  row('60730500', 'Yol muhandisligi', 'Matematika', 'Fizika', 155, ['muhandis', 'arxitektor'], 6),
  row('60730600', 'Gidrotexnika va geotexnika muhandisligi', 'Matematika', 'Fizika', 156, ['muhandis', 'arxitektor'], 6),
  row('60730400', 'Muhandislik kommunikatsiyalari qurilish va ekspluatatsiyasi', 'Matematika', 'Fizika', 154, ['muhandis', 'arxitektor'], 6),
  row('60730200', 'Kommunal infratuzilmani tashkil etish va boshqarish', 'Matematika', 'Fizika', 152, ['muhandis', 'arxitektor'], 5),
  row('60530300', 'Geologiya', 'Matematika', 'Fizika', 94, ['muhandis'], 5),
  row('60530400', 'Gidrologiya', 'Matematika', 'Geografiya', 95, ['muhandis', 'agronoom'], 4),
  row('60530800', 'Seysmologiya va seysmometriya', 'Matematika', 'Geografiya', 99, ['muhandis'], 4),
  row('60520100', 'Meteorologiya va iqlimshunoslik', 'Matematika', 'Geografiya', 90, ['muhandis', 'agronoom'], 4),
  row('61020100', 'Hayot faoliyati xavfsizligi', 'Matematika', 'Fizika', 192, ['muhandis'], 6),
  row('61020200', 'Mehnat muhofazasi va texnika xavfsizligi', 'Matematika', 'Fizika', 193, ['muhandis'], 5),
  row('61040200', 'Yol harakatini tashkil etish', 'Matematika', 'Fizika', 195, ['muhandis', 'tadbirkor', 'logist'], 5),
  row('61040100', 'Havodagi harakatni boshqarish', 'Fizika', 'Chet tili', 194, ['muhandis', 'tadbirkor'], 4),
  row('61040300', 'Havo kemalarining parvoz ekspluatatsiyasi', 'Fizika', 'Chet tili', 196, ['muhandis'], 4),
  // --------------------------------------------------------------- arxitektor
  row('60730100', 'Arxitektura', 'Matematika', 'Ona tili va adabiyoti', 151, ['arxitektor'], 20),
  row('60730900', 'Shahar qurilishi va loyihalash', 'Matematika', 'Fizika', 159, ['arxitektor'], 14,
    '«Shaharsozlik» nomli alohida yo\'nalish jadvalda yo\'q.'),
  row('60730800', 'Arxitektura yodgorliklari rekonstruksiyasi va restavratsiyasi', 'Matematika', 'Ona tili va adabiyoti', 158, ['arxitektor'], 10),
  row('60730700', "Qiymat injiniringi va ko'chmas mulkni boshqarish", 'Matematika', 'Fizika', 157, ['arxitektor', 'iqtisodchi'], 5),
  // ----------------------------------------------------------------- dizayner
  row('60210400', 'Dizayn', IJODIY, IJODIY, 202, ['dizayner'], 20,
    'Barcha dizayn yo\'nalishlari (grafik, interyer, kostyum, multimedia) shu kod ostida ijodiy imtihon orqali kiradi.'),
  row('60210600', 'Grafika', IJODIY, IJODIY, 204, ['dizayner'], 14),
  row('60110500', "Tasviriy san'at va muhandislik grafikasi", IJODIY, IJODIY, 197, ['dizayner'], 10),
  row('60210100', "Texnogen san'at", IJODIY, IJODIY, 200, ['dizayner'], 8),
  row('60210800', "Amaliy san'at", IJODIY, IJODIY, 206, ['dizayner'], 6),
  row('60210500', 'Rangtasvir', IJODIY, IJODIY, 203, ['dizayner'], 5),
  row('60210700', 'Haykaltaroshlik', IJODIY, IJODIY, 205, ['dizayner'], 4),
  row('60211000', "San'atshunoslik", IJODIY, IJODIY, 208, ['dizayner'], 4),
  row('60320100', 'Jurnalistika', IJODIY, 'Chet tili', 69, ['dizayner', 'tadbirkor', 'jurnalist'], 5,
    'Katalogda «Jurnalist» kasbi bor — bu yo\'nalish uni ham qamrab oladi.'),
  row('60320200', 'Axborot xizmati va jamoatchilik bilan aloqalar', IJODIY, 'Chet tili', 70, ['tadbirkor', 'dizayner', 'jurnalist'], 6),
  // ----------------------------------------------------------------- shifokor
  row('60910200', 'Davolash ishi', 'Biologiya', 'Kimyo', 182, ['shifokor'], 20),
  row('60910300', 'Pediatriya ishi', 'Biologiya', 'Kimyo', 183, ['shifokor'], 18),
  row('60910100', 'Stomatologiya', 'Biologiya', 'Kimyo', 181, ['shifokor', 'stomatolog'], 16),
  row('60910600', 'Oliy hamshiralik ishi', 'Biologiya', 'Kimyo', 185, ['shifokor', 'hamshira'], 14,
    'Rasmiy jadvalda «Hemshira» yoki «Tibbiyot ishi» nomli alohida bakalavr yo\'nalishi yo\'q.'),
  row('60910400', 'Tibbiy profilaktika ishi', 'Kimyo', 'Biologiya', 184, ['shifokor'], 12),
  row('60910800', 'Farmatsiya', 'Kimyo', 'Biologiya', 187, ['shifokor', 'farmatsevt'], 10,
    '«Farmatsevtika» so\'roviga mos rasmiy nom — «Farmatsiya»; 1-fan bu yerda Kimyo.'),
  row('60910900', 'Sanoat farmatsiyasi', 'Kimyo', 'Biologiya', 188, ['shifokor', 'farmatsevt'], 8),
  row('60910700', 'Fundamental tibbiyot', 'Kimyo', 'Biologiya', 186, ['shifokor'], 8),
  row('60920100', 'Ijtimoiy ish', 'Biologiya', 'Ona tili va adabiyoti', 189, ['shifokor', 'psixolog'], 4),
  row('60510100', 'Biologiya', 'Biologiya', 'Kimyo', 89, ['shifokor', 'agronoom', 'o-qituvchi'], 5),
  // ----------------------------------------------------------------- agronoom
  row('60810400', 'Agronomiya', 'Biologiya', 'Kimyo', 163, ['agronoom'], 20),
  row('60810600', "Qishloq xo'jaligi ekinlari seleksiyasi va urug'chiligi", 'Biologiya', 'Kimyo', 165, ['agronoom'], 16,
    '«Selektsiya va genetika» nomli alohida yo\'nalish jadvalda yo\'q.'),
  row('60810500', "O'simliklar himoyasi va karantini", 'Kimyo', 'Biologiya', 164, ['agronoom'], 14),
  row('60810200', 'Agrokimyo va tuproqshunoslik', 'Biologiya', 'Kimyo', 161, ['agronoom'], 12),
  row('60810300', 'Tuproq bonitirovkasi va yer degradatsiyasi', 'Biologiya', 'Kimyo', 162, ['agronoom'], 10),
  row('60811000', 'Meva-sabzavotchilik va uzumchilik', 'Biologiya', 'Kimyo', 169, ['agronoom'], 10),
  row('60810700', "Qishloq xo'jaligi mahsulotlarini saqlash va qayta ishlash texnologiyasi", 'Kimyo', 'Biologiya', 166, ['agronoom'], 10),
  row('60810800', 'Zooinjeneriya', 'Biologiya', 'Kimyo', 167, ['agronoom'], 10),
  row('60810100', "Qishloq xo'jaligini mexanizatsiyalashtirish", 'Matematika', 'Fizika', 160, ['agronoom', 'muhandis'], 12),
  row('60811100', "Dorivor o'simliklarni yetishtirish va qayta ishlash texnologiyasi", 'Biologiya', 'Kimyo', 170, ['agronoom', 'shifokor'], 6),
  row('60810900', 'Ipakchilik va tutchilik', 'Biologiya', 'Kimyo', 168, ['agronoom'], 4),
  row('60820100', "O'rmonchilik va aholi yashash joylarini ko'kalamzorlashtirish", 'Biologiya', 'Kimyo', 176, ['agronoom'], 8),
  row('60830100', 'Suv bioresurslari va akvakultura', 'Biologiya', 'Kimyo', 177, ['agronoom'], 6),
  row('60811200', "Suv xo'jaligi va melioratsiya", 'Matematika', 'Fizika', 171, ['agronoom', 'muhandis', 'meliorator'], 8),
  row('60811300', 'Gidrotexnika inshootlari va nasos stansiyalaridan foydalanish', 'Matematika', 'Fizika', 172, ['agronoom'], 6),
  row('60811400', 'Meliorativ gidrogeologiya', 'Fizika', 'Matematika', 173, ['agronoom'], 5),
  row('60811500', "Suv ta'minoti muhandislik tizimlari", 'Matematika', 'Fizika', 174, ['agronoom', 'muhandis', 'meliorator'], 5),
  row('60811600', 'Yer kadastri va yer tuzish', 'Matematika', 'Fizika', 175, ['agronoom', 'arxitektor'], 6),
  row('60840100', 'Veterinariya meditsinasi', 'Biologiya', 'Kimyo', 178, ['agronoom', 'veterinar'], 10,
    'Hayvonlar davolash yo\'nalishi — inson tibbiyoti yo\'nalishlaridan (6091xxxx) alohida.'),
  row('60840200', 'Veterinariya farmatsevtikasi', 'Biologiya', 'Kimyo', 179, ['agronoom', 'veterinar'], 6),
  row('60840300', 'Veterinariya sanitariya ekspertizasi', 'Biologiya', 'Kimyo', 180, ['agronoom', 'veterinar'], 6),
  row('60520200', 'Ekologiya va atrof-muhit muhofazasi', 'Kimyo', 'Biologiya', 91, ['agronoom', 'muhandis', 'ekolog'], 6),
  row('60530200', 'Geografiya', 'Geografiya', 'Matematika', 93, ['agronoom', 'o-qituvchi'], 6),
  // --------------------------------------------------------------- o'qituvchi
  row('60110400', "Boshlang'ich ta'lim", 'Ona tili va adabiyoti', 'Matematika', 8, ['o-qituvchi'], 20),
  row('60110800', 'Ona tili va adabiyoti: qoraqalpoq tili', 'Qoraqalpoq tili va adabiyoti', 'Tarix', 13, ['o-qituvchi'], 20,
    'Qoraqalpoqistonda «Ona tili» fani — Qoraqalpoq tili. Bir kod ostida 6 variant: rus (10), qirg\'iz (11), qozoq (12), turkman (14), tojik (15).'),
  row('60110700', "O'zbek tili va adabiyoti", "O'zbek tili va adabiyoti", 'Chet tili', 9, ['o-qituvchi'], 16),
  row('60230100', "Filologiya va tillarni o'qitish: qoraqalpoq tili", 'Qoraqalpoq tili va adabiyoti', 'Chet tili', 51, ['o-qituvchi'], 18,
    'Kod ostida 23 til varianti: o\'zbek tili — O\'zbek tili va adabiyoti + Chet tili (qator 41), ingliz tili — Ingliz tili + Ona tili va adabiyoti (qator 31), rus tili — Rus tili va adabiyoti + Chet tili (qator 40).'),
  row('60110900', 'Xorijiy til va adabiyoti: ingliz tili', 'Ingliz tili', 'Ona tili va adabiyoti', 16, ['o-qituvchi'], 14,
    'Bir kod ostida nemis (17), fransuz (18), koreys (19) variantlari ham bor.'),
  row('60110200', "Maktabgacha ta'lim", 'Biologiya', 'Ona tili va adabiyoti', 2, ['o-qituvchi', 'maktabgacha-tarbiyachi'], 14),
  row('60220300', 'Tarix', 'Tarix', 'Geografiya', 27, ['o-qituvchi'], 14),
  row('60540100', 'Matematika', 'Matematika', 'Fizika', 100, ['o-qituvchi'], 14,
    '«Matematika (o\'qitish metodikasi)» degan alohida yo\'nalish jadvalda yo\'q.'),
  row('60110100', 'Pedagogika', 'Tarix', 'Ona tili va adabiyoti', 1, ['o-qituvchi'], 12),
  row('60530500', 'Fizika', 'Fizika', 'Matematika', 96, ['o-qituvchi'], 12),
  row('60530100', 'Kimyo', 'Kimyo', 'Matematika', 92, ['o-qituvchi'], 10),
  row('60230200', "Tarjima nazariyasi va amaliyoti: ingliz tili", 'Ingliz tili', 'Ona tili va adabiyoti', 54, ['o-qituvchi', 'tarjimon'], 10,
    'Kod ostida nemis (55), fransuz (56), italyan (57), arab (58), turk (59), koreys (60) variantlari bor.'),
  row('60111300', "Texnologik ta'lim", 'Fizika', 'Matematika', 21, ['o-qituvchi'], 8),
  row('60111200', 'Jismoniy madaniyat', IJODIY, IJODIY, 199, ['o-qituvchi', 'murabbiy'], 6),
  row('60111100', "Milliy g'oya, ma'naviyat asoslari va huquq ta'limi", 'Tarix', 'Ona tili va adabiyoti', 20, ['o-qituvchi', 'yurist'], 6),
  row('60220500', 'Falsafa', 'Tarix', 'Ona tili va adabiyoti', 29, ['o-qituvchi'], 4),
  // ----------------------------------------------------------------- psixolog
  row('60310300', 'Psixologiya', 'Biologiya', 'Ona tili va adabiyoti', 67, ['psixolog'], 20),
  row('60110300', 'Maxsus pedagogika: logopediya', 'Biologiya', 'Ona tili va adabiyoti', 3, ['psixolog', 'o-qituvchi', 'logoped'], 10,
    '60110300 kodi ostida 5 maxsus pedagogika yo\'nalishi bor: oligofrenopedagogika (4), surdopedagogika (5), surdotarjimonlik (6, 1-fan — kasbiy imtihon), tiflopedagogika (7).'),
  row('60310400', 'Sotsiologiya', 'Matematika', 'Ona tili va adabiyoti', 68, ['psixolog'], 6),
  row('60220600', 'Antropologiya va etnologiya', 'Tarix', 'Geografiya', 30, ['psixolog'], 4),
  // --------------------------------------------------------------- iqtisodchi
  row('60410100', 'Iqtisodiyot', 'Matematika', 'Chet tili', 73, ['iqtisodchi'], 20),
  row('60410500', 'Moliya va moliyaviy texnologiyalar', 'Matematika', 'Chet tili', 77, ['iqtisodchi', 'moliyachi'], 16),
  row('60410200', 'Buxgalteriya hisobi', 'Matematika', 'Chet tili', 74, ['iqtisodchi', 'buxgalter'], 14),
  row('60410600', 'Bank ishi', 'Matematika', 'Chet tili', 78, ['iqtisodchi', 'moliyachi'], 12),
  row('60410300', 'Soliqlar va soliqqa tortish', 'Matematika', 'Chet tili', 75, ['iqtisodchi', 'buxgalter', 'moliyachi'], 10),
  row('60410700', 'Statistika', 'Matematika', 'Chet tili', 79, ['iqtisodchi'], 10),
  row('60411100', 'Jahon iqtisodiyoti va xalqaro iqtisodiy munosabatlar', 'Matematika', 'Chet tili', 83, ['iqtisodchi', 'tadbirkor'], 10),
  row('60410400', 'Bojxona ishi', 'Matematika', 'Chet tili', 76, ['iqtisodchi', 'tadbirkor'], 8),
  row('60411400', 'Mamlakatshunoslik', 'Matematika', 'Chet tili', 86, ['iqtisodchi', 'tadbirkor'], 5),
  // ---------------------------------------------------------------- tadbirkor
  row('60410800', 'Menejment', 'Matematika', 'Chet tili', 80, ['tadbirkor', 'iqtisodchi'], 20),
  row('60410900', 'Biznesni boshqarish', 'Matematika', 'Chet tili', 81, ['tadbirkor'], 18),
  row('60411200', 'Marketing', 'Matematika', 'Chet tili', 84, ['tadbirkor', 'marketolog'], 14),
  row('60411000', 'Inson resurslarini boshqarish', 'Matematika', 'Chet tili', 82, ['tadbirkor'], 10),
  row('61010400', 'Logistika', 'Matematika', 'Chet tili', 191, ['tadbirkor', 'muhandis', 'logist'], 12),
  row('61010100', "Turizm va mehmondo'stlik", 'Tarix', 'Chet tili', 190, ['tadbirkor', 'sayyohlik-mutaxassisi'], 10),
  row('60411300', 'Savdo ishi', 'Matematika', 'Chet tili', 85, ['tadbirkor', 'marketolog'], 8),
  row('60420200', 'Davlat va jamiyat boshqaruvi', 'Tarix', 'Chet tili', 88, ['tadbirkor', 'yurist'], 10),
  row('60310200', 'Xalqaro munosabatlar', 'Tarix', 'Chet tili', 66, ['tadbirkor', 'yurist'], 8),
  row('61010200', 'Sport faoliyati', IJODIY, IJODIY, 216, ['tadbirkor', 'murabbiy'], 3),
  // ------------------------------------------------------------------- yurist
  row('60420100', 'Yurisprudensiya', 'Huquqshunoslik fanlari', 'Chet tili', 87, ['yurist'], 20,
    '«Huquqshunoslik» nomli alohida kod yo\'q — rasmiy bakalavr yo\'nalishi nomi «Yurisprudensiya».'),
  row('60310100', 'Siyosatshunoslik', 'Tarix', 'Chet tili', 65, ['yurist'], 8),
  row('60320300', 'Arxivshunoslik', 'Tarix', 'Matematika', 71, ['yurist'], 4),
  row('60530700', 'Astronomiya', 'Fizika', 'Matematika', 98, ['muhandis', 'o-qituvchi'], 3),
];
