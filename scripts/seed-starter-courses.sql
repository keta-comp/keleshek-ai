-- Starter kurs kontenti: katalog bo'sh turmasin. Har bir dars to'liq matn,
-- reyting/sharh/akkaunt raqamlari ixtiro qilinmagan (NULL/0 qoladi).
-- Muallif: platforma egasining profili (keyin haqiqiy o'qituvchiga o'tkazilishi mumkin).
-- Idempotent: shu uuid'li yozuvlar avval o'chiriladi, keyin qo'shiladi.

BEGIN;

DELETE FROM lessons WHERE module_id IN (
  '0cb20618-e15e-48dd-8ed8-363171e57732','9284daad-7255-4b9e-aec6-3bb098248500','06b33d41-e542-4a9e-81e0-d36ad386bc3c',
  '7c7c06fb-5779-4500-ae01-30f53db488a3','1752f089-6b66-46b8-afef-a62745c14041','14e99810-e594-49c0-a7f4-8dc77f50a71e',
  'ab2b4f61-2425-49f4-accd-7272d0f26467','19769640-d99e-42c6-9b62-aa3b973faa41','fb3cabf8-9825-48d6-8b86-45b63343f874',
  '07130d05-8e70-4ff0-a293-39dd6c0afd86','a4c14909-5c51-433d-9c76-587a8aa0ae02','cb491392-e314-4f66-8589-771df95de0cf',
  'f7054061-e715-41cf-bfd0-67c97b4561e0','ff894398-194a-4aea-abaf-d9e310feaa33','dde88047-7084-4f44-8fb0-1d30d2b7f54d',
  'd1339270-c1ce-44df-b65b-18153d18e933','924797a1-7648-4eae-b386-b38f2d61422b','17e89ac7-e935-4630-b926-7ff3b599f9d3',
  '8250646a-5755-4a81-a216-1ac58880ebef'
);
DELETE FROM course_modules WHERE id IN ('8250646a-5755-4a81-a216-1ac58880ebef');
DELETE FROM course_modules WHERE course_id IN (
  'ff722628-37ea-4e38-a166-9d37644aeddf','e24fa831-09b5-4705-a2d4-69eaf425085f','bacc731f-90d9-4057-87b3-0960d67577d9',
  '265c400c-dd3a-4250-bc05-9edcc068cdc7','f0d1ea7a-cd09-42f2-abfa-60e62be90f0d','66231443-1218-4d87-b1d1-aee0b76b75f9'
);
DELETE FROM courses WHERE id IN (
  'ff722628-37ea-4e38-a166-9d37644aeddf','e24fa831-09b5-4705-a2d4-69eaf425085f','bacc731f-90d9-4057-87b3-0960d67577d9',
  '265c400c-dd3a-4250-bc05-9edcc068cdc7','f0d1ea7a-cd09-42f2-abfa-60e62be90f0d','66231443-1218-4d87-b1d1-aee0b76b75f9'
);

INSERT INTO courses (id, teacher_id, title, description, category, price, is_free, has_certificate, status, moderation_status) VALUES
('ff722628-37ea-4e38-a166-9d37644aeddf','160a6012-e5a4-4854-afac-d22f1969de3b',
 'Kasbni tanlash asoslari',
 'Kasb tanlovi hayotdagi eng katta qarorlardan biri. Bu kursda o''z qiziqishingiz, qobiliyatingiz va rejalaringizni amaliy mashqlar orqali tahlil qilib, o''zingizga mos yo''nalishni tanlash bosqichlarini bosib o''tasiz. Kurs matn darslardan iborat, har bir darsda kichik amaliyot bor.',
 'Boshqa', 0, true, false, 'published', 'approved'),
('e24fa831-09b5-4705-a2d4-69eaf425085f','160a6012-e5a4-4854-afac-d22f1969de3b',
 'Dasturlash: birinchi qadamlar',
 'Dasturlash qanday ishlaydi, kompyuter fikrlash nima va zamonaviy yo''nalishlar (web, mobil, ma''lumotlar, AI) bir-biridan nimasi bilan farq qiladi? Hech qanday dastur o''rnatmasdan, oddiy brauzer orqali birinchi kodlaringizni yozib ko''rasiz.',
 'Dasturlash', 0, true, false, 'published', 'approved'),
('bacc731f-90d9-4057-87b3-0960d67577d9','160a6012-e5a4-4854-afac-d22f1969de3b',
 'Testga tayyorgarlik: strategiya va rejalar',
 'Katta testlarda muvaffaqiyat faqat bilimga emas — to''g''ri strategiyaga ham bog''liq. Bu kursda test formatini tushunish, kunlik tayyorgarlik rejasini tuzish, xatolar bilan ishlash va test kunida o''zingizni yaxshi his qilish bo''yicha amaliy usullarni o''rganasiz.',
 'Boshqa', 0, true, false, 'published', 'approved');

INSERT INTO course_modules (id, course_id, title, description, order_index) VALUES
('0cb20618-e15e-48dd-8ed8-363171e57732','ff722628-37ea-4e38-a166-9d37644aeddf','O''zingni taniy boshlash','Qiziqish, qobiliyat va qiymatlaringizni ajratib ko''rish',0),
('9284daad-7255-4b9e-aec6-3bb098248500','ff722628-37ea-4e38-a166-9d37644aeddf','Kasblar olamini o''rganish','Ma''lumot topish, sohalar bilan tanishish va kasbni sinash',1),
('06b33d41-e542-4a9e-81e0-d36ad386bc3c','ff722628-37ea-4e38-a166-9d37644aeddf','Qaror va reja','Tanlovlarni solishtirish va harakat rejasi tuzish',2),
('7c7c06fb-5779-4500-ae01-30f53db488a3','e24fa831-09b5-4705-a2d4-69eaf425085f','Dasturlash bilan tanishuv','Dastur qanday ishlaydi va dasturchi nima qiladi',0),
('1752f089-6b66-46b8-afef-a62745c14041','e24fa831-09b5-4705-a2d4-69eaf425085f','Birinchi kodingiz','Brauzerda JavaScript bilan amaliy mashqlar',1),
('14e99810-e594-49c0-a7f4-8dc77f50a71e','e24fa831-09b5-4705-a2d4-69eaf425085f','Yo''nalish tanlash va reja','Qaysi sohadan boshlash va qanday o''rganish',2),
('ab2b4f61-2425-49f4-accd-7272d0f26467','bacc731f-90d9-4057-87b3-0960d67577d9','Test formatini tushunish','Qoidalar, fanlar va ballar bilan ishlash',0),
('19769640-d99e-42c6-9b62-aa3b973faa41','bacc731f-90d9-4057-87b3-0960d67577d9','Samarali tayyorgarlik','Kunlik reja, xatolar daftari va sinov testlari',1),
('fb3cabf8-9825-48d6-8b86-45b63343f874','bacc731f-90d9-4057-87b3-0960d67577d9','Test kuni','Vaqt boshqaruvi va hayajon bilan ishlash',2);

INSERT INTO lessons (id, module_id, title, description, order_index, content_type, text_content, video_duration, is_preview) VALUES
-- ===== Kurs 1: Kasbni tanlash asoslari =====
('6c8bbf81-67b5-4713-a934-fd5fb6219b16','0cb20618-e15e-48dd-8ed8-363171e57732',
 'Kasb tanlash nega muhim qaror?',
 'Kasb tanlashni oddiy tanlov emas, tadqiqot sifatida ko''rishni o''rganamiz.',
 0,'text',
 $txt$Bu darsda kasb tanlash nima uchun oddiy tanlov emasligini va uni qanday qadam-baqadam yondashuv bilan qilish mumkinligini ko'ramiz.

Kasb — sizning kundalik hayotingizning katta qismini egallaydigan faoliyat. U daromadingiz, rejimingiz, atrofingizdagi odamlarga ta'sir qiladi. Shu sababli «birinchi ko'rganimni tanlayman» yoki «barcha shu kasbni aytib chiqdi» degan yondashuv ko'pincha sizni qiziqtirmaydigan yo'nalishga olib boradi.

Yaxshi yangilik shundaki: kasb tanlashni bir kunda qilish shart emas. Uni tadqiqot sifatida ko'ring: avval o'zingizni o'rganasiz (1-modul), keyin kasblar olamini (2-modul), so'ng ikkalasini solishtirib qaror va reja tuzasiz (3-modul).

Muhim tamoyillar:
- Tanlovni «abadiy» deb qaramang. Hayotda odamlar yo'nalishini o'zgartirishi tabiiy holat.
- «Kasb» va «o'qish yo'nalishi» bir xil emas. Bir yo'nalish ko'p kasblarga olib boradi: masalan, matematika chuqur o'rganilgan odam dasturchi, tahlilchi yoki o'qituvchi bo'lishi mumkin.
- Xorijda yoki internetda «chiroyli» ko'ringan kasb sizning sharoitingiz va kundalik hayotingizga mos kelmasligi mumkin. Muomala qilingan manba — o'zingizning haqiqiy holatingiz.

Amaliyot: bugungacha kasb tanlovingizga ta'sir qilgan 5 ta omilni yozing — kimlar maslahat berdi, qanday ishlar sizga yoqadi, nimadan xavotirlanmoqdasiz. Bu ro'yxat keyingi darslarda ishlatiladi.$txt$,
 420, true),
('828b1f37-75eb-46c3-af06-e028cdd1effd','0cb20618-e15e-48dd-8ed8-363171e57732',
 'Qiziqish va qobiliyat — ikki xil narsa',
 'Ko''p chalkashadigan ikki tushunchani ajratib o''rganamiz.',
 1,'text',
 $txt$Kasb tanlashda eng ko'p chalkashadigan ikki tushuncha bor: qiziqish va qobiliyat.

Qiziqish — sizga yoqadigan, vaqtingiz sezilmay qoladigan faoliyat. Qobiliyat — shu faoliyatda tez o'sishingizga yordam beradigan xususiyat. Ularning farqi muhim: qiziqish bo'lmagan mehnat charchatadi, qobiliyat bo'lmagan yo'nalishda natija uzoq kutib motivatsiya pasayadi.

Biror mavzuga qiziqishingiz bor-yo'qligini aniqlashning oddiy belgisi: u haqida ko'proq bilgan sari qiziqishingiz oshadimi yoki kamayadimi? Masalan, dasturlashga qiziqtirilgan odam «tillar nimasi bilan farq qiladi?» degan savolning javobini zerilmay izlasa — bu kuchli belgi.

O'zingizni tashxislash uchun savollar:
1. Darslardan yoki shug'ullanishlardan qaysi biri charchatib qo'ymaydi?
2. Tushunmagan mavzuni o'zingiz qo'shimcha izlaysizmi?
3. Odamlar bilan ishlash yoqadimi yoki yolg'iz, tinch muhitda ishlashmi?
4. Aniq qoidalar va sonlar bilan ishlash yoqadimi, yoki g'oyalar va ijodmi?

Javoblaringiz kasb turlarini farqlashda yordam beradi: odamlar bilan ishlash (o'qituvchi, shifokor), raqamlar bilan (tahlilchi, buxgalter), texnika bilan (dasturchi, muhandis), ijod bilan (dizayner, musiqachi).

Amaliyot: 4 savolga javob yozing va javoblaringizga mos 3 ta kasb yo'nalishini boshlang'ich ro'yxatga tushiring. Bu ro'yxat 2-modulda tekshiriladi.$txt$,
 480, false),
('64048a9b-0f6e-4d1d-8de5-3ac1e908746f','0cb20618-e15e-48dd-8ed8-363171e57732',
 'Qiymatlaringiz va istagan hayot tarzingiz',
 'Kasb faqat ish emas — u sizning kunlik hayotingizning shakli.',
 2,'text',
 $txt$Ikkita odam bir xil kasbda ishlashi mumkin, lekin ularning hayoti butunlay boshqacha ko'rinishi mumkin: biri shaharda ofisda, boshqasi kichik shaharchada erkin jadvalda ishlaydi. Kasb tanlashda shuning uchun kasbning o'zi bilan birga hayot tarzini ham ko'rib chiqing.

Hayot tarzi savollari:
- Katta shaharda yashash va ishlashga tayyormisiz, yoki yaqin atrofda qolish sizga muhimmi?
- Barqaror, aniq jadval muhimmi yoki o'z vaqtingizni o'zingiz tashkil qilish yoqadimi?
- Ishga kirishdan oldin uzoq o'qish (otm, magistratura) imkoningiz va xohishingiz bormi?
- Daromadning o'sish sur'ati mi, yoki darhol barqaror daromad mi sizga muhimroq?

Qiymatlar haqidagi savollar:
- Nimadan katta mamnunlik his qilasiz: boshqalarga yordam, mahsulot yaratish, hal qilingan murakkab masala, tan olingan mahorat?
- Kimning oldida o'z ishingiz bilan maqtanishdan mamnun bo'lasiz? (Bu savol g'alati ko'rinadi, lekin odamlarning motivatsion manbai haqida ko'p narsa aytaberadi.)

Bu javoblar kasb ro'yxatingizni qisqartirishga yordam beradi: masalan, tinch yashash muhimi bo'lsa, faqat poytaxt bo'limlarida ko'chib o'tish talab qiladigan yo'nalishlar orqadan qoladi.

Amaliyot: hayot tarzi va qiymat savollariga javob yozing. So'ng boshlang'ich ro'yxatdagi 3 yo'nalishni shu javoblar bilan solishtirib, har biriga mosligi haqida 1-2 gap yozing.$txt$,
 480, false),
('f8986b8c-5a8c-4ae2-bd68-4c94fe51c835','9284daad-7255-4b9e-aec6-3bb098248500',
 'Kasb haqida to''g''ri ma''lumot topish',
 'Kasblar haqida haqiqiy va aniq manbalardan bilim olish.',
 0,'text',
 $txt$Kasb tanlashda eng xavfli manba — boshqalardan eshitilgan «shu kasb oson va puli ko'p» degan gaplar. Haqiqiy tasvirni topish uchun uch xil manbadan foydalaning.

1. Rasmiy manbalar: o'quv yo'nalishlari, imtihonlar va kirish shartlari haqidagi rasmiy ma'lumotlar. Bu manbalar kasbning o'zini emas, yo'l xaritasini aniq beradi: qaysi fandan qanday test topshirish kerak, necha yil o'qiladi.

2. Haqiqiy odamlar: sizni qiziqtirgan kasbdan ishlayotgan odam bilan gaplashish eng kuchli manba. Suhbat uchun savollar: «Kunlik ishingiz aslida nimadan iborat?», «Kasbga kirishning qiyin tomoni nima?», «Endi boshlayotgan odamga nimaga e'tibor berishini aytardingiz?». Bir necha odam bilan gaplashsangiz, tasvir ko'proq to'liq bo'ladi.

3. Vakansiyalar: ish portallarida sizni qiziqtirgan kasb bo'yicha vakansiyalarni o'qing. Talablardan qanday ko'nikmalar so'ralayotganini yozib oling — bu sizning o'qish rejangizning asosi bo'ladi.

Ehtiyot bo'lish kerak: ijtimoiy tarmoqlarda ko'rsatilgan hayot ko'pincha faqat eng yaxshi kuni ko'rsatadi. Bitta odamning tajribasi barcha bo'limdagi holatni aytib bermaydi.

Amaliyot: ro'yxatingizdagi 3 yo'nalish bo'yicha har birida 2-3 ta vakansiya topib, ko'p so'ralayotgan talablarni yozing. Kamida bitta yo'nalish bo'yicha suhbat qilishga harakat qiling va javoblarni yozing.$txt$,
 480, false),
('39e0ef0c-8bed-4e39-8ac4-9a5992cae8a1','9284daad-7255-4b9e-aec6-3bb098248500',
 'Sohalar xaritasi: qaysi yo''nalishlar bor?',
 'Kasblar olamini katta guruhlarga bo''lib ko''rish.',
 1,'text',
 $txt$Yuzlab kasbni bittadan o'rganish imkonsiz. Shuning uchun ularni katta guruhlarga bo'lib, har guruhning mohiyatini tushunamiz.

- Texnika va IT: dasturchi, tarmoq mutaxassisi, ma'lumotlar tahlilchisi. Asosiy ish — masalani texnik vositalar bilan hal qilish, ko'p vaqt ekran oldida o'tadi.
- Tibbiyot va salomatlik: shifokor, hamshira, farmatsevt. Uzoq o'qish kerak, ish odamlar bilan bevosita aloqada, mas'uliyat yuqori.
- Ta'lim va pedagogika: o'qituvchi, murabbiy, metodist. Ish odamlar bilan bog'liq, sabr va tushuntirish mahorati muhim.
- Iqtisodiyot va moliya: buxgalter, tahlilchi, bank mutaxassisi. Raqamlar, qoidalar va aniqlik bilan ishlash.
- Muhandislik va qurilish: muhandis, texnik mutaxassis. Loyihalar, chizmalar va obyektlar bilan ishlash.
- Ijod va dizayn: dizayner, muharrir, tadbirkorlik g'oyalari bilan ishlovchi. Ish ko'pincha loyiha bo'yicha boradi, o'z faoliyatingizni portfoliyo orqali ko'rsatasiz.
- Huquq va xavfsizlik: yurist, himoyachi. Qonunlar va hujjatlar bilan ishlash.
- Qishloq xo'jaligi va ekologiya: agronom, ekspert. Tabiiy sharoit va uzoq muddatli loyihalar.

Har guruhda sizni qiziqtirgan biror kasb bormi? Agar biror guruh hech qanday javob bermasa, uni o'tib ketish mumkin — bu ham foydali natija: izlanish doirasi toraymoqda.

Amaliyot: har guruh uchun «qiziq» / «juda qiziq emas» belgisini qo'ying. «Qiziq» belgisini olgan guruhlardan har birida 2 ta konkret kasb yozing.$txt$,
 540, false),
('748237fa-0038-426e-9b0f-31596d1bd4f2','9284daad-7255-4b9e-aec6-3bb098248500',
 'Kasbni sinab ko''rish yo''llari',
 'Faqat o''qib emas — qilib ko''rish orqali bilish.',
 2,'text',
 $txt$Kasbni haqiqiy sinov — uni biror shaklda qilib ko'rish. Bundan keyin qiziqishning «chiroyli» emas, «haqiqiy» ekanligini bilasiz.

Sinab ko'rish yo'llari:
- Kichik bepul darslar: sizni qiziqtirgan soha bo'yicha kirish darajasidagi darslarni o'qib, biror kichik amaliy topshiriq bajaring (masalan, bu platformadagi «Dasturlash: birinchi qadamlar» kursi).
- Volonterlik: tadbirlarda yordamchi bo'lish, kichik loyihalarga qo'shilish. Haq to'lanmasa ham, muhitni ichidan ko'rasiz.
- Kichik amaliy ishlar: tanishlardan yoki o'z atrofingizdan kichik buyurtmalar oling (masalan, oddiy grafika, matn tuzatish, dastur yozish).
- Kuzatuv: tanish bo'lgan biror mutaxassisning ish kunini bir necha soat kuzatish — kundalik ishning haqiqiy sur'atini beradi.
- Maktabdagi loyihalar: fan olimpiadalar, loyihaviy ishlar, maktublar tanlovi — shu yo'nalishning «ta'mini» beradi.

Bir ogohlantirish: ishga kirish yoki o'qishga kirish nomidan katta summa so'raydigan takliflarga ehtiyot bo'ling. Rasmiy o'tm va rasmiy ishga qabul to'lovlari ochiq va hujjatlashtirilgan bo'ladi.

Amaliyot: ro'yxatingizdagi eng kuchli 2 ta yo'nalish uchun sinov yo'lini tanlang (masalan, kichik dars + suhbat) va uni keyingi 2 hafta ichida bajarish uchun konkret sana bilan yozing.$txt$,
 480, false),
('8bdf8f7b-ff99-42c1-88b3-4efee2cfe946','06b33d41-e542-4a9e-81e0-d36ad386bc3c',
 'Tanlovlarni solishtirish: o''z matritsangiz',
 'Emotsional emas — jadval bilan qaror qilish usuli.',
 0,'text',
 $txt$Bir nechta yo'nalish «yoqadi» bo'lsa, qaror qiyinlashadi. Bunday paytda oddiy solishtirish jadvali yordam beradi.

Matritsa tuzish:
1. Vertikal o'qda sizning yo'nalishlaringizni yozing (2-4 ta).
2. Gorizontal o'qda mezonlar: qiziqish darajasi, qobiliyat imkoniyati, o'qish shartlari sizga mosmi, ta'lim xarajati va davomiyligi, bitiruvdan keyingi imkoniyatlar, siz istagan hayot tarzi bilan mosligi.
3. Har katakni 1 dan 5 gacha baholang (5 — juda yaxshi mos keladi). Bahoni his bilan bering, lekin oldingi darslarda yozgan javoblaringizga tayaning.
4. Mezonlarni teng ahamiyatli emas: sizga muhimroq mezonga katta vazn bering (masalan, qiziqish ×3, xarajat ×2). Umumiy ball = baho × vazn.

Jadvalning maqsadi — «majburiy javob berish» emas: u sizning fikringizni ko'rinadigan qiladi. Ko'pincha hisob-kitobdan keyin bitta yo'nalish sezilarli ustun chiqadi, yoki ikkala yo'nalish o'rtasidagi farq aniq nima ekanligini ko'rasiz.

Agar natija bir necha kundan keyin ichingizga muvofiq bo'lmasa — bu ham signal: ehtimol, ba'zi mezonlarni yoki vaznlarni noto'g'ri belgilagansiz, javoblarni qayta ko'rib chiqing.

Amaliyot: 3 ta yo'nalish uchun to'liq matritsa tuzing va natijani yozing. Keyingi darsda shu tanlov rejasiga aylantiriladi.$txt$,
 480, false),
('00164aec-0ae1-4f2e-9bee-51843e1d51cc','06b33d41-e542-4a9e-81e0-d36ad386bc3c',
 'Shaxsiy harakat rejasi tuzish',
 'Tanlovni konkret qadamlarga aylantirish.',
 1,'text',
 $txt$Qaror faqat qaror qolmasligi kerak — uni reja bilan kuchaytiramiz. Reja uch muddatga bo'linadi.

Yaqin 30 kun: konkret bajariladigan ishlar.
- Sinov topshirig'ini bajaring (oldingi darsdagi reja bo'yicha).
- Tanlangan yo'nalish bo'yicha kirish darslarini o'qib chiqing.
- Biror mutaxassis bilan suhbat qiling (agar hali bo'lmagan bo'lsa).
- O'qish yo'nalishi va imtihon shartlari rasmiy manbalardan yozib oling.

3-6 oy: o'rganish rejasi.
- Qaysi fanlarga kuchli tayyorgarlik kerakligini aniqlang va haftalik o'rganish vaqtingizni rejalashtiring.
- Biror kichik loyihani bajarib, natijani portfoliyo (namoyish papkasi) sifatida saqlang.

Bir yil va undan keyin: yo'nalish bo'yicha katta qadamlar — otmga hujjat, imtihonlar, birinchi amaliy tajriba.

Reja ishlashi uchun uchta qoida:
- Har bir band bajarilishi aniq bo'lishi kerak («dasturlashni o'rganaman» emas, «haftada 3 marta 40 daqiqa dasturlash mashqi»).
- Rejani yozib qo'ying va har hafta bir marta qisqa tekshiring: nima bajarildi, nima ko'chirildi.
- Bitta reja B o'ylab qo'ying: agar tanlangan yo'nalish bo'lmagan bo'lsa-chi? Reja B sizni qo'rquvdan, to'xtashdan saqlaydi.

Amaliyot: 30 kunlik rejangizni to'liq yozing va birinchi bandni hozir boshlang. Kursni shu reja bilan yakunlaymiz.$txt$,
 420, false),
-- ===== Kurs 2: Dasturlash: birinchi qadamlar =====
('7c9c425d-45f6-4595-9e23-181f573c7a2b','7c7c06fb-5779-4500-ae01-30f53db488a3',
 'Kod dunyosi: dastur qanday ishlaydi?',
 'Dasturlashning asosiy g''oyasi oddiy: aniq ko''rsatmalar ketma-ketligi.',
 0,'text',
 $txt$Dastur — bu kompyuterga berilgan ko'rsatmalar ketma-ketligi. Eng oddiy misol: choy pishirish ko'rsatmasi. «1) Choynekka suv quying. 2) Unga qo'y qiling. 3) Suv qaynaguncha kutib turing.» Agar qadamlarni noto'g'ri tartibda bersangiz («qo'y qiling» deb, suv quymasdan), natija chiqmaydi. Kompyuter bilan ham aynan shunday: u ko'rsatmani aynan, hech narsa «o'ylab» qo'ymaydi, bajaradi.

Dasturchining asosiy mahorati — katta masalani bunday aniq qadamlarga bo'lish. Masalan, «to'plamda eng katta sonni topish» degan masala bunday yoziladi: «1) Birinchi sonni olib, uni eng kattasi deb belgila. 2) Keyingi sonni ol. 3) Agar u hozirgi eng kattadan kattaroq bo'lsa, uni eng kattasi deb almashtir. 4) Ro'yxat tugaguncha 2-3-bosqichni takrorla. 5) Natijani ko'rsat.»

Dasturlash tili — odam va kompyuter o'rtasidagi til. O'zbek, rus, ingliz tillari kabi har birida o'z qoidalari bor: Python, JavaScript, C#, Java va boshqalar. Ular bir-biridan grammatikasi va qaysi sohada qulayligi bilan farq qiladi, lekin asosiy g'oyalar barchasida umumiy.

Dunyodagi dasturlar hamma joyda: brauzeringiz shu sahifani ko'rsatayotganda dastur ishlaydi, telefoningizdagi har bir ilova — dastur, bank kartyasi, avtobus jadvali, elektr hisoblagich — hammasi dasturlar bilan ishlaydi.

Amaliyot: bitta kundalik ishni (masalan, xonani tartibga solish yoki non sotib olish) 6-8 qadamdan iborat aniq ko'rsatma sifatida yozing. Har bir qadam qanchalik «aniq» ekanligini tekshiring: boshqa odam sizning yozganingiz bo'yicha amal qila oladimi?$txt$,
 420, true),
('5bc17032-4d77-4df1-ad49-b5b2663faedf','7c7c06fb-5779-4500-ae01-30f53db488a3',
 'Kompyuter fikrlash: algoritmlar',
 'Algoritm — hal qilish yo''lining aniq yozilgan shakli.',
 1,'text',
 $txt$Algoritm — muammoni hal qilishning qadam-baqadam aniq yo'li. Yaxshi algoritmning belgilari: qadamlar tartibli, har qadam aniq, amallar cheklangan vaqt ichida tugaydi.

Kompyuter fikrlashning asosiy tushunchalari:

Shart (agar): «Agar havo issiq bo'lsa — shiptikka chiq; aks holda — kurtka kiying.» Dasturlarda bu if/else deb yoziladi: dastur shartning rost yoki noto'g'riligiga qarab har xil yo'l boradi.

Sikl (takrorlash): «To'plamdagi har bir son uchun shu ishni qil.» Dasturlarda bu for/while deb yoziladi: kompyuter takrorlashda kuchli — million marta xatosiz takrorlay oladi.

O'zgaruvchi: qiymatni saqlaydigan «nomli quti». Masalan, «engKatta» nomli o'zgaruvchi hozirgi eng katta sonni saqlaydi va siklda yangilanib boradi.

Mashq: telefon kitobicha (yoki sinf ro'yxati bo'yicha) odam topish algoritmini yozing. Oddiy variant: boshidan oxirigacha har ismda tekshirish. «O'rta nuqtadan boshlab yo'nalishni tanlash» degan takomillashtirilgan variant esa binary search deb ataladigan mashhur algoritmning g'oyasi — o'yin «1 dan 100 gacha soni top»da siz allaqachon bu usulni qo'llayotgan bo'lasiz.

Muhim odat: algoritmni yozishdan oldin odam tilida «qanday qadamlar kerak?» degan savolga javob bering. Kod — bu faqat shu qadamlarning boshqa tilda yozilishi.

Amaliyot: ikkita algoritm yozing (1) uyda topa olmagan narsani izlash, (2) haftalik xarajatni hisoblash. Har birida shart va sikldan kamida bittadan ishlating.$txt$,
 480, false),
('d273d5a1-137d-45c4-bfea-baba231fb8d0','7c7c06fb-5779-4500-ae01-30f53db488a3',
 'Tillar va yo''nalishlar: web, mobil, ma''lumotlar, AI',
 'Har yo''nalishning mohiyati va qanday tillar bilan ishlanadi.',
 2,'text',
 $txt$Dasturlash sohalari bir-biridan ish turiga va asosiy tillariga bo'yicha farqlanadi.

Web (saytlar va veb-ilovalar) — eng katta bozorlardan biri. Frontend — foydalanuvchi ko'radigan qism: HTML (tuzilma), CSS (ko'rinish), JavaScript (harakat). Backend — foydalanuvchi ko'rmaydigan qism: ma'lumotlar bazasi, hisob-kitoblar, xavfsizlik (ko'pincha Python, Node.js, PHP va boshqalar bilan). Web yo'nalishini boshlash oson: brauzeringiz kifoya, birinchi natijani ko'rish tez.

Mobil ilovalar: Android uchun Kotlin yoki Java, iOS uchun Swift. Ish o'z ilovangizni telefonda ishga tushirib ko'rish bilan boshlanadi, lekin ilova do'konlari orqali joylashtirish qoidalarini o'rganish kerak.

Ma'lumotlar va tahlil: Python tilida jadvallar bilan ishlash, grafiklar chizish, prognozlar tuzish. Matematika va statistikani yoqtiruvchilar uchun qulay.

Sun'iy intellekt (AI): ma'lumotlar yo'nalishining davomi — modellar o'qitish va ulardan foydalanish. Bu yo'nalish matematikani ko'proq talab qiladi, lekin tayyor kutubxonalar bilan kirish darajasi ham mavjud.

O'yinlar: C# bilan Unity yoki boshqa muhitlar. Ijod va texnikaning uyg'unligi.

Til tanlashdan qo'rkmang: birinchi tilni to'liq o'rganib chiqqan odam ikkinchi tilni ancha tez o'zlashtiradi, chunki asosiy tushunchalar (o'zgaruvchi, shart, sikl, funksiya) hammasida umumiy.

Amaliyot: o'zingizga ikkita savol bering: (1) qaysi yo'nalishning natijasini ko'rish sizni ko'proq quvantadi — sayt, ilova, grafik yoki o'yin? (2) bu yo'nalishning boshlang'ich tili qaysi? Javobni yozib qo'ying — keyingi darslarda uni sinab ko'ramiz.$txt$,
 540, false),
('dc7b70f0-062c-4b66-8e23-d1697aeb2e7f','1752f089-6b66-46b8-afef-a62745c14041',
 'Brauzerda JavaScriptni sinash',
 'Hech narsa o''rnatmasdan, birinchi kodni yozamiz.',
 0,'text',
 $txt$Bu darsda birinchi kodni yozamiz. Buning uchun hech qanday dastur kerak emas — faqat brauzer.

Qadam-baqadam:
1. Brauzeringizda yangi bo'sh varaq oching.
2. Klaviaturadan F12 tugmasini bosing (yoki o'ng tugma → «Tekshirish» / Inspect). Oyna ochiladi.
3. Oshnoqda «Console» / «Konsol» yorlig'ini toping va bosing.
4. Kursorni konsolga qo'ying va shu kodni yozib, Enter bosing:
   console.log('Salom, dunyo!');
5. Natijada «Salom, dunyo!» yozuvi chiqadi — siz birinchi dasturningizni ishlatdingiz.

Konsol shuningdek, oddiy hisob-kitobni bajaradi. Sinab ko'ring:
2 + 3
10 * 7
(4 + 8) / 2

O'zgaruvchi bilan ishlashni ham sinang:
let ism = 'Alisher';
console.log('Salom, ' + ism + '!');

endi ism o'zgaruvchisining qiymatini o'zgartirsangiz, javob ham o'zgaradi.

Xatolar bilan ishlash haqida: kodda xato bo'lsa, konsol qizil xabar ko'rsatadi va xato qayerdaligini aytadi. Bu yomon xabar emas — bu kompasyuter sizga «bu yerda tushunmadim» deydi. Har bir dasturchi kuniga ko'p marta xato ko'radi; asosiy mahorat — xato xabarini o'qiy bilish.

Amaliyot: (1) o'z ismingiz bilan salomlashuv yozing. (2) Ikkala sonni qo'shib natijani ko'rsating. (3) Bitta ataylab xatoli kod yozing (masalan, console.log(ism2)) va xato xabarini o'qing.$txt$,
 480, false),
('2a034812-e748-4e09-a9c1-e534269c02f8','1752f089-6b66-46b8-afef-a62745c14041',
 'O''zgaruvchilar, shartlar va sikllar',
 'Dasturning uch asosiy qurilish bloki bilan ishlash.',
 1,'text',
 $txt$Hamma tillar uchta asosiy blokdan quriladi: o'zgaruvchi, shart va sikl. Ularni JavaScript'da sinab ko'ramiz (oldingi darsdagidek konsolda).

O'zgaruvchi — qiymat saqlaydigan nomli joy:
let ball = 72;
const ism = 'Dilnoza';
let — keyinchalik o'zgartiriladigan qiymat uchun, const — o'zgarmas qiymat uchun.

Shart (if/else) — dasturni har xil yo'lga bo'luvchi:
if (ball >= 60) {
  console.log('Imtihondan o'tdi');
} else {
  console.log('Imtihondan o'tolmadi');
}
Shart ichidagi belgilar: >= (katta yoki teng), < (kichik), === (tengmi), !== (teng emas).

Sikl (for) — takroriy ish:
for (let i = 1; i <= 5; i++) {
  console.log('Qadam ' + i);
}
Bu kod 1 dan 5 gacha raqamlarni chiqaradi. i++ — i ni birga oshirish.

Uchtasini birgalikda: 60 dan yuqori ball olganlar sonini sanash:
let ballar = [55, 80, 92, 41, 67];
let yuqori = 0;
for (let i = 0; i < ballar.length; i++) {
  if (ballar[i] >= 60) {
    yuqori = yuqori + 1;
  }
}
console.log('Yuqori ball: ' + yuqori);

Amaliyot: (1) 1 dan 10 gacha faqat juft sonlarni chiqaruvchi sikl yozing. (2) Ballar ro'yxati uchun o'rtacha ballni hisoblovchi kod yozing (masalani qadamlarga bo'ling: yig'indi → o'rtacha → ko'rsatish).$txt$,
 540, false),
('77f7bc1c-1167-4a74-a1ac-1e7c85d11d71','1752f089-6b66-46b8-afef-a62745c14041',
 'Amaliy topshiriq: oddiy hisoblagich',
 'O''rganilganlarni bitta kichik dasturga jamlaymiz.',
 2,'text',
 $txt$Bu darsda o'rganilgan uch blokni (o'zgaruvchi, shart, sikl) bitta kichik dasturga jamlaymiz: o'rtacha ball va maksimal ball hisoblovchi «tahlilchi».

Vazifa. Quyidagi ma'lumot bilan ishlaydigan kod yozing:
let ballar = [68, 91, 45, 77, 88, 59];

Dastur shu narsalarni hisoblab, konsolga chiqaradi:
1. Nechta ball bor (ballar.length).
2. Umumiy yig'indi (sikl bilan yig'iladi).
3. O'rtacha ball (yig'indi / sonlar).
4. Eng katta ball (sikl va shart bilan).
5. Agar o'rtacha 70 dan kattsa «Yaxshi natija», aks holda «Qo'shimcha mashq kerak» chiqsin (shart).

Masalani qadamlarga bo'lish taktikasi:
- Avval faqat yig'indi hisoblovchi kodni yozib, ishlatib ko'ring.
- Keyin o'rtachani qo'shing.
- Keyin eng katta sonni qo'shing: let max = ballar[0]; deb boshlang va siklda shart bilan yangilang.
- Oxirida shartni qo'shing.

Har qadamdan keyin kodni ishga tushiring va natijani tekshiring. Kichik qadamlar bilan ishlash — dasturchining asosiy odati: katta kodni birdan yozib, so'ng topishdan ko'ra, kichik qismni tekshirib o'shirish ancha tez.

Qo'shimcha masala (agar xohlasangiz): minimal ballni ham toping va 60 dan past ballar sonini sanang.

Amaliyot: dasturni yozing va natijalar bilan ishlang. Ballar ro'yxatini o'z sonlaringiz bilan almashtirib, natijalar o'zgarganini ko'ring. Bu kichik loyiha sizning birinchi «portfoliyo» namunasiga aylanadi.$txt$,
 540, false),
('fa8193d3-a39b-4160-824c-7b003c5abab4','14e99810-e594-49c0-a7f4-8dc77f50a71e',
 'Qaysi yo''nalishdan boshlash kerak?',
 'Tanlovni vaqt, maqsad va imkoniyat bilan moslashtirish.',
 0,'text',
 $txt$Dasturlashni boshlash uchun yo'nalish tanlash muhim, lekin uning ustida qo'rqib to'xtash mumkin emas. To'g'ri tanlov uch savolga bog'liq.

Savol 1: maqsadingiz nima?
- Ish/ichki tizimlar tuzish, sayt qilish bilan qiziqish → web (frontend'dan boshlash).
- O'z ilovangizni telefonda ko'rishni xohlaysiz → mobil.
- Jadvallar, grafiklar, tahlillar → ma'lumotlar (Python).
- O'yin yaratishni xohlaysiz → o'yin yo'nalishi.

Savol 2: qancha vaqtingiz bor?
Haftada 2-3 soat bo'lsa, web yoki Python'dan boshlash osonroq: birinchi natijani ko'rish tez, muhit o'rnatish eng oddiy. Vaqt ko'p bo'lsa, istalgan yo'nalishni tanlash mumkin.

Savol 3: qaysi natijani ko'rish sizni ko'proq quvantadi?
Bu savolni jasorat bilan bering. Ko'rinadigan natija (sayt, ilova) ko'p uchun kuchli motivatsiya; hisoblangan natija (grafik, prognoz) matematikani yoqtiruvchilar uchun.

Umumiy tavsiya: bir yo'nalishni kamida 2-3 oy barqaror o'rganib chiqing, keyin baholang. Har hafta boshqa tilni almashtirish — eng ko'p uchraydigan xato: natija ham, qiziqish ham to'planmaydi. Birinchisini to'liq o'rganib bo'lgandan keyin ikkinchi til ancha tez o'zlashtiriladi.

Yana bir to'xtatuvchi savol: «til eskirib qolmasa?» Tillar o'rtasida ko'nikmalar (masala bo'lish, algoritm o'ylash, xatolar bilan ishlash) o'tadi — o'rganish jarayonining o'zi yo'qolmaydi.

Amaliyot: uch savolga javob yozing va tanlovni aniq nom bilan yozing (masalan, «2-3 oy web: HTML, CSS, JavaScript»). Bu yo'nalish keyingi darsdagi rejaga asos bo'ladi.$txt$,
 480, false),
('ec68840c-9a73-41fb-9fdb-34bbd7a8725d','14e99810-e594-49c0-a7f4-8dc77f50a71e',
 'O''rganish rejasi va o''dat',
 'Kunlik kichik mashqlar — natijaning asosiy yo''li.',
 1,'text',
 $txt$Dasturlashni o'rganishda eng hal qiluvchi omil — talant emas, barqaror odat. Kuniga 30-40 daqiqa mashq, haftada 5-6 kun — haftada bir marta 5 soatlik mashqdan ancha samaraliroq, chunki miya orasiz dam olgan vaqtda ham o'rganilganini mustahkamlaydi.

Rejaning shakli:
- Har hafta 1 ta aniq mavzu (masalan, «shartlar», keyingi hafta «sikllar»).
- Har mashqda kamida bitta kod yozish — faqat o'qish yoki video ko'rish emas.
- Har hafta oxirida o'z kodlaringizni qayta ko'rib chiqish va noto'g'ri yozilgan joyni tuzatish.

Loyihalar bilan o'rganish: mavzuni o'rgangach, uni ishlatib kichik loyiha qiling. Kichik loyihalar misolga ko'ra: hisoblagich (bu kursdagi amaliy topshiriq), «to-do» ro'yxati, oddiy o'yin (sonni top), o'z maktabingiz jadvalini chiqaruvchi sahifa. Har loyihani saqlang — bu sizning portfoliyo (namoyish papkasi) boshlanishi.

Qiyin paytlarda nima qilish:
- Kod ishlamasa: xato xabarini oxirigacha o'qing, kodni qismlarga bo'lib tekshiring.
- Mavzu tushunarsiz bo'lsa: boshqa manbadan shu mavzuni o'qing (har xil tushuntirishlar bir-birini to'ldiradi) va kichik misol yozing.
- Motivatsiya pasaysa: portfoliyoingizni ko'ring — allaqachon qanday ishlar qilganingizni ko'rish kuchli yordam beradi.

Amaliyot: 2 haftalik rejani yozing: har kun qanday vaqt qisqasida, qanday mavzu va qanday mashq. Birinchi mashqni bugun bajaring — rejani «qog'ozda yo'q» qilmang.$txt$,
 420, false),
-- ===== Kurs 3: Testga tayyorgarlik =====
('80fb3ab8-afd5-469a-80cd-deff508ef98b','ab2b4f61-2425-49f4-accd-7272d0f26467',
 'Test topshirish: umumiy qoidalar',
 'Test formati bilan tanishish va strategiya nega kerakligi.',
 0,'text',
 $txt$Katta testlar (otm testlari va boshqalar) maxsus shaklda o'tkaziladi: har savolga bir nechta javob varianti beriladi, ulardan bittasi to'g'ri hisoblanadi va javoblar maxsus varaqda belgilanadi. Bu shakl bilan ishlash — o'z-o'zidan o'rganiladigan mahorat: bir xil bilim bilan yaxshi tayyorlangan ishtirokchi ko'proq ball to'playdi.

Bu kursdagi muhim ogohlantirish: har yil qoidalar, fanlar ro'yxati va ballar hisoblash shakli o'zgarishi mumkin. Shu sababli bu kurs aniq raqamlarni yodga solmaydi — u umumiy strategiya beradi. Aniq qoidalar har yili rasmiy manbalardan (OTM va rasmiy kanallardan e'lon qilinadi) tekshirilishi kerak. Rasmiy manba bilan tekshirish odatini o'zingizga shart qilib qo'ying: tanlov va tayyorgarlik faqat aniq, yangilangan qoidalar asosida bajariladi.

Test shaklining o'ziga xos tomonlari:
- Vaqt chegarasi bor: savollar soni va vaqtni o'lchash oldindan ma'lum bo'lsa, o'z sur'atingizni sinovlarda shakllantirish mumkin.
- Har savol teng darajada emas: ba'zilari oddiy, ba'zilari uzoq hisob talab qiladi. Tartibni o'zingiz belgilash — muhim strategiya (keyingi modullarda o'rganiladi).
- Javob varaqasi alohida to'ldiriladi: belgilash tartibi va xatosiz to'ldirish — bu ham mashq talab qiladi.
- Ba'zi qoidalarda noto'g'ri javob uchun jarima tizimi bo'lishi mumkin — «taxmin qilish» strategiyasi shu qoidaga bog'liq bo'ladi, shuning uchun qoidani oldindan bilish muhim.

Amaliyot: o'zingizni qiziqtirgan yo'nalish bo'yicha (yoki majburiy fanlar bo'yicha) rasmiy manbadan test shakli haqidagi ma'lumotni topib, asosiy qoidalarni yozing: necha savol, qancha vaqt, javoblar qanday belgilanadi.$txt$,
 420, true),
('810639c9-1b31-4843-8a61-95635642d843','ab2b4f61-2425-49f4-accd-7272d0f26467',
 'Fanlar va bloklar tanlovi',
 'Kasb maqsadi bilan test fanlarini moslashtirish.',
 1,'text',
 $txt$Otmga kirishda fanlar majburiy va tanlov bo'limlardan iborat bo'lishi mumkin: majburiy fanlar (odatda o'quv yili davomida o'rganiladigan asosiy fanlar) va siz tanlaydigan yo'nalish fanlari. Aniq ro'yxat yildan yilga o'zgarishi mumkin — uni rasmiy manbadan tekshiring. Bu darsda tanlov mantiqini o'rganamiz.

Tanlovning uch mezoni:

1. Kasb talabi: sizni qiziqtirgan kasb qanday fanlarni talab qiladi? Masalan, texnik yo'nalishlar matematika va fizikaga; tibbiyot biologiya va kimiyoqa; ta'lim yo'nalishlari o'z faniga kuchli tayyorgarlikka tayanadi. Kasb maqsadingizni fan ro'yxati bilan solishtiring.

2. Sizning kuchli fanlaringiz: o'sha fanlarda natijangiz qanday? Agar ikki yo'nalish bir xil darajada qiziq bo'lsa, sizning kuchli fanlaringizga tayanadigan yo'nalish odatda xavfsizroq tanlov.

3. Tayyorgarlik imkoni: mavjud vaqtingiz ichida qaysi fanda ko'proq o'sish mumkin? Ba'zi fanlarda 2-3 oyliq tizimli ish bilan natija sezilarli o'sadi; ko'p yildan beri o'rganilmagan fanlarda uzoqroq vaqt kerak.

Bu uch mezonni solishtirish uchun oddiy jadval tuzing: har fan uchun «kasbim uchun kerakmi», «mening kuchli fanimmi», «o'sish uchun vaqt bor mi» degan savollarga 1-5 baho bering. Eng yuqori umumiy baholi tanlov — strategik tanlov.

Bitta muhim ogohlantirish: fan tanlovi bir marta abadiy qilingan qaror emas — lekin uni tez-tez o'zgartirish tayyorgarlikning mustahkamligiga zarba beradi. Bir marta to'liq tahlil qilib, so'ng barqaror tanlov bilan ishlash samaraliroq.

Amaliyot: uch mezon bo'yicha jadval tuzing va o'z tanlovingizni yozib qo'ying. Tanlovni rasmiy manbadagi fan ro'yxati bilan tekshirib qo'ying.$txt$,
 480, false),
('b70a516c-4161-4fd1-8f73-21d64943af9d','ab2b4f61-2425-49f4-accd-7272d0f26467',
 'Ballar bilan ishlash: ehtimolli natijangiz',
 'Ball tizimini tushunish va o''z o''rnini topish.',
 2,'text',
 $txt$Test natijasi ko'pincha ball shaklida chiqadi va o'qish joylari ballning ma'lum chegarasini talab qiladi. Ballar hisoblash shakli yildan yilga o'zgarishi mumkin, shuning uchun bu darsda umumiy mantiqni o'rganamiz va raqamlarni rasmiy manbadan tekshirishni mashq qilamiz.

Umumiy mantiq:
- Har fanning savollar soni va har savolning ahamiyati farq qilishi mumkin — bir fan uchun bir ball boshqa fan uchun bir ball bilan teng emas.
- Ba'zi qoidalarda noto'g'ri javob uchun jarima tizimi bo'lishi mumkin: bunday tizimda savolsiz taxmin qilish strategiyasi yo'q — o'zingizni boshqacha olib borishingiz kerak bo'ladi. Qoidani oldindan bilish shart.
- O'qish joylari so'rov balli yildan yilga o'zgaradi: o'tgan yil ko'rsatkichi faqat taxminiy tayanch — uni aniq manbadan ko'rib, «taxminan shu daraja» degan fikr bilan ishlatish kerak.

«Ehtimolli natijangiz»ni topish usuli:
1. Bir necha marta sinov testini vaqt bilan topshirib, natijalaringizni yozing (rasmiy namuna testlar — eng yaxshi manba).
2. Natijalarni jadvalga qo'ying: sana, har fan bo'yicha ball, umumiy ball.
3. O'sish tendensiyasini ko'ring: haftalik mashqdan keyin ball o'zgarayaptimi?
4. O'z natijangiz bilan sizni qiziqtirgan o'qish joylarining so'rov ballini (o'tgan yillik, taxminiy) solishtiring: farq qancha? Shu farq — sizning o'sish maqsadingiz.

Bu yondashuv «men baribir topolmayman» yoki «hamma narsa tayyor» degan taxminlarni aniqlangan raqamlar bilan almashtiradi. Aynan aniqlangan maqsad — reja tuzishning asosi (keyingi modulda).

Amaliyot: bitta rasmiy namuna testni vaqt bilan topshirib, har fan bo'yicha natijangizni yozing. Bu sizning boshlang'ich nuqtangiz.$txt$,
 480, false),
('d5df3f4b-9495-428f-9c58-6557463e8dd7','19769640-d99e-42c6-9b62-aa3b973faa41',
 'Kunlik reja tuzish',
 'Vaqtni fanlar bo''yicha taqsimlash usuli.',
 0,'text',
 $txt$Tayyorgarlikning asosiy resursi — vaqt. Vaqtni tasodifiy ishlatish o'rniga oddiy rejani tuzamiz.

Asosiy tamoyil: muntazam kichik sessiyalar boshqa kam uchraydigan uzun mashg'ulotlardan samaraliroq. Kuniga 45-60 daqiqa tizimli ish, haftada 5-6 kun — ko'p uchun yetarli.

Reja tuzish qadamlari:
1. Haftalik jadvalda o'zgaruvchan (barqaror bo'lgan) vaqtlarini belgilang: masalan, har kuni 17:00-18:00. Odat bir vaqtda bor bo'lsa, uni bajarish osonroq.
2. Fanlarni kunlarga taqsimlang: masalan, bir kun ikki fan (har biri 25-30 daqiqa), keyingi kun boshqa ikki fan. Har bir fan haftada kamida 2 marta shug'ullanishi kerak.
3. Sessiya tuzilishi: 10 daqiqa oldingi mavzuni takrorlash → 35 daqiqa yangi mavzu/mashq → 10 daqiqa kichik test yoki xatolarni ko'rib chiqish.
4. Og'ir fan sizning kuchli ong holatingizdagi vaqtda o'rganilsin (kimlar uchun ertalab, kimlar uchun kechqurun — o'zingizni kuzating).
5. Haftada bir kun takrorlash kuni: shu haftada o'rganilgan butun mavzular tezkor takrori.

Reja bajarilishini tekshirish: reja yozilgan varaqda har sessiyadan keyin belgi qo'ying (bajarildi / qisman / yo'q). Hafta oxirida bajarilmagan sessiyalar sababini ko'ring: reja juda qiyin bo'lsa (ko'p yo'q belgi) — uni kichraytiring. Rejani bajarish mumkin bo'lgan shaklda saqlash muhim: haftasiga 3 sessiya barqaror bajarilgan reja, haftasiga 10 sessiyalik bajarilmaydigan rejadan samarali.

Amaliyot: keyingi 7 kunlik rejangizni yozing: qaysi kun, qaysi vaqt, qaysi fan. Hafta oxirida bajarilganlik belgilarini sanang.$txt$,
 480, false),
('fdd2c5a8-bcf2-4f03-adf3-5dba65955ba1','19769640-d99e-42c6-9b62-aa3b973faa41',
 'Xatolar daftari usuli',
 'Xatolar takrorlanmasligi uchun tizimli usul.',
 1,'text',
 $txt$Tayyorgarlikda eng qimmatli resurs — sizning xatolaringiz. Ular aniqlangan zaif joyni ko'rsatadi. «Xatolar daftari» — xatolarni to'plash va takrorlanishini oldini olishning oddiy tizimi.

Daftar tuzilishi. Har xato uchun yozing:
1. Masala (yoki savol) mohiyati qisqa: «Kvadrat tenglama diskriminantni noto'g'ri hisobladim».
2. Xato sababi — uch guruhdan qaysi biri:
   a) mavzuni bilmaganlik;
   b) mantiq yoki hisobda kichik xato (dikkat);
   c) vaqt tanqisligi yoki hayajon.
3. To'g'ri yechimning kalit qadami.
4. Bir haftadan keyin shu savolning o'xshashini yana bir marta yechish (takror qatori).

Ishlash tartibi: har mashq yoki sinov testdan keyin barcha xatolarni daftarga yozing. Haftada bir marta faqat xatolar bo'yicha sessiya qiling: yangi mavzu emas — faqat xatolarning takrori va o'xshash masalalarni yechish.

Bir-ikki haftadan keyin sanash mumkin: qaysi sabab guruhidan xatolar ko'p?
- «bilmaganlik» ko'p bo'lsa — o'rganish rejasida shu mavzularning vaqti kuchaytiriladi.
- «dikkat» ko'p bo'lsa — yechimni tekshirish odati (oxirgi 2-3 daqiqa tekshiruv) kuchaytiriladi.
- «vaqt» ko'p bo'lsa — vaqt bilan mashqlar soni ko'paytiriladi.

Bu tizimning kuchi oddiy: sizning xatolaringiz sizning individual rejangizni yozib beradi. Kitoblar yoki darslar umumiy bo'ladi, xatolar daftari — sizning faqat sizga mos yo'nalish bergan rejingiz.

Amaliyot: bugun yechilgan mashqdan (yoki sinov testdan) xatolarni daftarga to'liq shakl bilan yozing. Agar bugun xato bo'lmasa — qiyinroq mashq tanlab yeching.$txt$,
 480, false),
('51bdfcbe-b9db-437d-ae05-3fa85c145dab','19769640-d99e-42c6-9b62-aa3b973faa41',
 'Sinov testlari va tahlili',
 'Sinov testlar to''g''ri ishlatish yo''li.',
 2,'text',
 $txt$Sinov testlari tayyorgarlikning asosiy «o'lchagichi», lekin to'g'ri ishlatilganda.

Asosiy qoida: sinov testi sharoiti haqiqiy testga qanchalik yaqin bo'lsa, o'lchagich shunchalik aniq. Ya'ni: vaqt cheklanadi, yordam (kitob, telefon) yo'q, to'liq test ko'rinishida topshiriladi. O'rindiqda bir-ikki savolni vaqt bilan yechish — bu mashq; to'liq vaqt bilan butun test — bu o'lchash. Ikkalasi kerak, lekin ularning maqsadi farq qiladi.

Chastota: tayyorgarlikning boshida haftada 1 marta to'liq sinov yetarli; test yaqinlashgan sari chastota o'stiriladi (keyingi haftada 2-3 marta). Har sinovdan keyin kamida shuncha vaqt tahlilga ketadi — sinov sanasi yoki natija emas, o'sish yo'li muhim.

Tahlil qadamlari (har sinovdan keyin):
1. Har fan bo'yicha to'g'ri javoblar sonini yozing.
2. Har xato uchun sababni aniqlang va xatolar daftari shaklida yozing (bilmaganlik / dikkatsizlik / vaqt).
3. Vaqt bilan bog'liq savollarni ajratib ko'ring: qaysi savollarga vaqt yetmadi?
4. Bir hafta oldingi natija bilan solishtiring: qaysi fan o'sdi, qaysi turg'un?
5. Keyingi hafta rejasini shu tahlildan tuzing: o'sish sekin faniga ko'proq vaqt.

Sinov natijasining o'zini test davomida pasaytirishga yo'l qo'ymang: bitta yomon natija — maslahat emas, bu ma'lumot. Natijaning emas, xatolar sababining o'zgarishini kuzatib boring: 3-4 haftadan keyin «bilmaganlik» xatolari kamayayotganini ko'rasiz — bu haqiqiy o'sish belgisi.

Amaliyot: bir hafta ichida bir to'liq sinov topshiring va 5 ta tahlil qadamini to'liq bajaring. Natijalarni va keyingi hafta rejasini yozib qo'ying.$txt$,
 480, false),
('63252e98-94ce-4c6b-8f7c-bc952af371f0','fb3cabf8-9825-48d6-8b86-45b63343f874',
 'Vaqt boshqaruvi va javob strategiyasi',
 'Test davomida vaqt va tartibni o''z qo''lingizga olish.',
 0,'text',
 $txt$Test kuni vaqt sizning asosiy resursingiz. Uning o'ziga xosligi: u cheklangan va oldindan ma'lum. Shu sababli strategiya oldindan sinovlarda tayyorlanishi kerak — test kuni yangi usullar sinash joyi emas.

Sur'atni oldindan o'lchang: sinov testlarda har bir savolga o'rtacha qancha vaqt sarfayotganingizni aniqlang. Haqiqiy testda savollar soni va vaqt (rasmiy manbadan) bo'yicha o'z sur'atingizni solishtiring: yetarlimi? Yetmasa — vaqt bilan mashq chastotasi oshiriladi.

Savollar tartibi — o'zingiz belgilang:
1. Birinchi yurish: faqat osongina yechiladigan savollar. Qiyin savollar belgilanadi va o'tib ketiladi.
2. Ikkinchi yurish: belgilangan qiyin savollarga vaqt ajratiladi.
3. Oxirgi daqiqalar: javoblar varaqasini to'liq va to'g'ri to'ldirilganini tekshirish.

Bu tartibning mantiqi: har savol bir xil ball beradi — oson savolni chala qoldirib qiyin savolda o'tirib ketish eng katta yo'qotish. Oson savollar avval to'planadi — ball barqaror o'sadi.

Noto'g'ri javob uchun jarima tizimi haqidagi qoida (rasmiy manbadan tekshiring) strategiyani o'zgartiradi: jarima yo'q bo'lsa va variantlar orasida ikkita ehtimolligini sanay olsangiz, taxmin strategiyasi foyda keltirishi mumkin; jarima tizimi bor bo'lsa, noaniq savolda taxmin qilish ehtiyotkorlik bilan o'tkaziladi.

Mashqlarda shu tartibni qo'llang: har mashq testni ikki yurish tartibida yeching — tartib odatga aylanishi kerak.

Amaliyot: keyingi sinov testdagi ikki yurish tartibini qo'llang va ikki yurish bilan bir yurish tartibining natijasini solishtirib ko'ring. Qaysi tartibda siz ko'proq ball to'playsiz?$txt$,
 480, false),
('9f1cc4cd-fdf9-4c42-87c9-f33d9f3bf54e','fb3cabf8-9825-48d6-8b86-45b63343f874',
 'Hayajonni boshqarish',
 'Test kuni o''zingizni yaxshi his qilish uchun tizim.',
 1,'text',
 $txt$Hayajon — test oldidagi tabiiy holat: organizm muhim ishga tayyorlanmoqda. Maqsad hayajonni butunlay yo'qotish emas — uni ishlaydigan darajada ushlab turish.

Eng kuchli vosita — barqaror tayyorgarlikning o'zi: sinov testlarda shu kabi sharoitni bir necha marta kechirgan odam haqiqiy testda ko'proq tinch bo'ladi, chunki miya uchun bu «yangi voqea» emas. Shu sababli strategiya va mashq modullari — hayajon bilan kurashning asosiy qismi.

Testdan bir hafta oldin:
- Uyqu rejimini barqarorlashtiring: bir vaqtda yotib, bir vaqtda turish. Test oldingi kecha qo'shimcha uxlash emas — bir haftalik barqaror uyqu ko'proq yordam beradi.
- Tayyorgarlikning so'nggi kunda yangi mavzu o'rganish emas — faqat takror va xatolar daftari.
- Hujjatlar va kerakli narsalarni kechqurun bir joyga yig'ib qo'ying: ertalab qidiruv — qo'shimcha hayajon manbai.

Test kuni:
- Ertalabki ovqat odatiy bo'lsin — yangi va og'ir mahsulot emas.
- Joyga odatdagidan 15-20 daqiqa ertaroq borib, muhitga o'rganib oling.
- Agar hayajon kuchaysa: nafas mashqi — 4 soniya nafas olish, 4 soniya ushlab turish, 4 soniya chiqarish; 2-3 marta takrorlanadi. Bu oddiy mashq organizmni tinchlantiradi.
- Test davomida bir savolda «qotib qolgan» bo'lsangiz — uni belgilab o'tib ketib, keyingi savollarni qiling. Bu tartib 8-darsda o'rganilgan ikki yurish strategiyasining bir qismi.

Testdan keyingi kun ham rejalashtirilgan bo'lsin: natijani kutish davri uzoq his qilinadi — shu davrda odatiy mashg'ulotlar (sport, do'stlar, hobbi) eng yaxshi davolash vositasi.

Amaliyot: test kuningiz uchun shaxsiy «kuni rejasi»ni yozing: bir hafta oldin, test kechqurun, ertalab va test davomida qanday qadamlar bajariladi. Bu reja tayyor bo'lsa — hayajonning katta qismi tartibga aylanadi.$txt$,
 360, false);

INSERT INTO courses (id, teacher_id, title, description, category, price, is_free, has_certificate, status, moderation_status) VALUES
('265c400c-dd3a-4250-bc05-9edcc068cdc7','160a6012-e5a4-4854-afac-d22f1969de3b',
 'Sun''iy intellekt bilan o''qish va ishlash',
 'Sun''iy intellekt hamma joyda: telefon, tarjimon, qidiruv va platformamizning AI Mentorida. Bu kursda AI nima va nima emasligini, undan o''qishda va kasb tanlashda to''g''ri foydalanishni, javoblariga tanqidiy qanday baholashni va nimalardan ehtiyot bo''lish kerakligini o''rganasiz.',
 'Dasturlash', 0, true, false, 'published', 'approved'),
('f0d1ea7a-cd09-42f2-abfa-60e62be90f0d','160a6012-e5a4-4854-afac-d22f1969de3b',
 'Ingliz tili: mustaqil o''rganish tizimi',
 'Ingliz tili o''z-o''zidan emas, tizim bilan o''rganiladi. Bu kursda maqsad va darajani aniqlash, kunlik qisqa mashq rejasi, so''zlarni eslab qolishning ilmiy usuli, grammatikani naqshlar orqali o''zlashtirish va tinglash-gapirishni rivojlantirish tizimini bosqichma-bosqich qurasiz.',
 'Ingliz tili', 0, true, false, 'published', 'approved'),
('66231443-1218-4d87-b1d1-aee0b76b75f9','160a6012-e5a4-4854-afac-d22f1969de3b',
 'Matematika: mustaqil tayyorgarlik',
 'Matematika qobiliyat emas, to''g''ri qurilgan mashq tizimi natijasi. Bu kursda o''z darajangizni aniqlash, asosni mustahkamlash, masalani bosqichma-bosqich yechish, xatolar daftarini yuritish va uzoq muddatli o''sish rejasi tuzishni o''rganasiz.',
 'Matematika', 0, true, false, 'published', 'approved');

INSERT INTO course_modules (id, course_id, title, description, order_index) VALUES
('07130d05-8e70-4ff0-a293-39dd6c0afd86','265c400c-dd3a-4250-bc05-9edcc068cdc7','AI bilan tanishuv','Sun''iy intellekt nima, nima emas va qayerlarda uchraydi',0),
('a4c14909-5c51-433d-9c76-587a8aa0ae02','265c400c-dd3a-4250-bc05-9edcc068cdc7','To''g''ri savol va tekshirilgan javob','Prompt yozish va AI javobiga tanqidiy baho berish',1),
('cb491392-e314-4f66-8589-771df95de0cf','265c400c-dd3a-4250-bc05-9edcc068cdc7','Mas''uliyat, xavfsizlik va kelajak','Halollik, shaxsiy ma''lumotlar va kasblarga ta''siri',2),
('f7054061-e715-41cf-bfd0-67c97b4561e0','f0d1ea7a-cd09-42f2-abfa-60e62be90f0d','Tizimni qurish','Maqsad, daraja va kunlik mashq rejasi',0),
('ff894398-194a-4aea-abaf-d9e310feaa33','f0d1ea7a-cd09-42f2-abfa-60e62be90f0d','Lug''at va grammatika','So''zlarni eslab qolish va grammatikani naqshlar bilan o''rganish',1),
('dde88047-7084-4f44-8fb0-1d30d2b7f54d','f0d1ea7a-cd09-42f2-abfa-60e62be90f0d','Tinglash va gapirish','Tilni faol ishlatishga o''tish',2),
('d1339270-c1ce-44df-b65b-18153d18e933','66231443-1218-4d87-b1d1-aee0b76b75f9','Boshlash va asos','Darajani aniqlash va fundamental bilimlarni mustahkamlash',0),
('924797a1-7648-4eae-b386-b38f2d61422b','66231443-1218-4d87-b1d1-aee0b76b75f9','Masala yechish tizimi','Bosqichli yechish va xatolar bilan ishlash',1),
('17e89ac7-e935-4630-b926-7ff3b599f9d3','66231443-1218-4d87-b1d1-aee0b76b75f9','Uzluksiz o''sish','Kunlik mashq, resurslar va uzoq muddatli reja',2);

INSERT INTO lessons (id, module_id, title, description, order_index, content_type, text_content, video_duration, is_preview) VALUES
-- ===== Kurs 4: Sun'iy intellekt bilan o'qish va ishlash =====
('bcc8ef5f-d3f0-4dd0-b482-095c5d8bd012','07130d05-8e70-4ff0-a293-39dd6c0afd86',
 'Sun''iy intellekt nima va nima emas?',
 'AI haqidagi ko''p tushunchalarni to''g''rilaymiz.',
 0,'text',
 $txt$Bu darsda sun'iy intellekt (AI) nima ekanligini oddiy so'zlar bilan aniqlaymiz va uning haqidagi eng ko'p tarqalgan xato tushunchalarni to'g'rilaymiz.

AI nima: katta hajmdagi matn va ma'lumot bilan o'qitilgan tizim. U savolga o'xshash narsalarni ko'rganda, o'qigan namunalariga tayanib javob tuzadi. Bu javoblar ko'p hollarda foydali, chunki namunalar juda ko'p — lekin bu «hamesha to'g'ri» degani emas.

AI nima emas:
- U odam kabi tushunmaydi. U sizning savolingizning ma'nosini his qilmaydi, matndagi naqshlarni davom ettiradi.
- U doim haqiqatni aytmaydi. Ba'zan ishonchli eshitilgan, lekin noto'g'ri javob beradi — bunga mualliflar ham «xato javob» deydi.
- U o'ylaydigan, his qiladigan shaxs emas. «U o'yladi», «u xohlaydi» degan iboralar — qulay metafora, haqiqat emas.
- U yangi maxfiy bilimga ega emas. Uning bilimlari o'qitilgan ma'lumotlarga bog'liq va cheklangan sanagacha bo'lishi mumkin.

Bu nima uchun muhim? Chunki AI bilan ishlashning asosiy qoidasi shu yerdan kelib chiqadi: AI javobi — boshlang'ich material, tayyor javob emas. Uning javobini odam o'qiydi, tekshiradi va mas'uliyatni o'z zimmasiga oladi. Keyingi darslarda shu qoidani amalda qanday bajarishni o'rganamiz.

Yaxshi tomoni ham bor: AI savol berishga, matn o'rganishga, g'oyani tuzishga yordam beradi — bu yordamdan foydalanmaslik ham noto'g'ri qaror. Muhimi nima uchun, qanday maqsadda va qanday tekshiruv bilan ishlatishni bilishdir.

Amaliyot: har qanday AI xizmatiga uchta savol bering (masalan, «fotografiya bilan shug'ullanishni qanday boshlash kerak?»). Har javobni o'qib, o'zingizga ikki savol bering: qaysi qismi mantiqan ishonchli ko'rinadi va qaysi qismini boshqa manbada tekshirish kerak? Uch savol uchun javoblaringizni yozib qo'ying.$txt$,
 420, true),
('c1de2b77-057a-4901-a97d-cad21d411bd8','07130d05-8e70-4ff0-a293-39dd6c0afd86',
 'AI qayerda uchraydi',
 'Kundalik hayotdagi AI holatlarini tanib o''rganamiz.',
 1,'text',
 $txt$Ko'pchilik AI bilan «chat» shaklida tanishadi — savol yozasiz, javob olasiz. Lekin AI undan ancha keng: siz allaqachon kundalik hayotda bir necha marta ishlatmoqdasiz, shuni tanib olish darsning maqsadi.

Kundalik hayotdagi AI holatlari:
- Telefon klaviaturasida so'zlarni taklif qilish va tilda yozish.
- Tarjima dasturlari: gapni zudlik bilan tarjima qilish — bu ham o'qitilgan model ishidir.
- Kamera: raqamlarni topish, yuzni aniqlash, rasmdagi matnni o'qish.
- Qidiruv tizimlari: savolni tushunib, to'g'ridan-to'g'ri javob berishga urinish.
- Videolar va musiqa tavsiyalari: siz ko'rgan kontentga qarab keyingisini taklif qilish.
- Yozuvlarni tozalash: uzoq audio yoki maqolani qisqa xulosaga aylantirish.

Platformamizda ham AI bor: AI Mentor sahifasida kasb tanlash bo'yicha savollaringizni bera olasiz, AI tahlil sahifasida test natijalaringiz asosida kengroq tahlil olasiz. Ular bilan ishlash — bu kursning nazariy qismini darhol amalda sinash imkoniyati.

Muhim kuzatish: ushbu barcha holatlarda AI biror «qaror qabul qilmaydi» — u taklif beradi, tahrirlaydi, tushuntiradi. Yakuniy qaror — yozishingiz, tanlovingiz, javobingiz sizniki bo'lib qoladi. Ushbu «yordamchi bo'lish» roli AI bilan ishlashning eng salomat modeli va keyingi modullarda ana shu modelni o'rganamiz: savolni to'g'ri yozish (2-modul), javobni tekshirish (2-modul), chegaralar (3-modul).

Amaliyot: shu kunni eslang va siz ishlatgan AI holatlarini yozing — kamida 5 ta. Ularning ichidan biriga «u menga qanday qarorda yordam berdi?» degan savol bering. AI yo'qligida shu holat qanday kechardi, deb ham yozib chiqing.$txt$,
 360, false),
('1d6b7ddf-cb25-4e38-88c9-9cbb48fa8dad','a4c14909-5c51-433d-9c76-587a8aa0ae02',
 'Prompt — savolni to''g''ri yozish',
 'Yaxshi savol yaxshi javob olib kelishini o''rganamiz.',
 0,'text',
 $txt$AI xizmatiga yozilgan savol «prompt» deb ataladi. Promptning sifati javobning sifatini bevosita belgilaydi: xuddi o'qituvchiga «buni tushuntir» so'rash bilan «bu mavzuni boshlang'ich darajada, misollar bilan, 10 daqiqada tushuntir» so'rash farqi kabi.

Ishlaydigan promptning to'rt qismi:
1. Kontekst — kimsiz va nima uchun so'raysiz. «9-sinf o'quvchiman, matematika olgosiga tayyorlanmoqchiman».
2. Vazifa — aniq nima qilish kerakligi. «Menga haftalik mashq rejasi tuzib ber».
3. Format — javob qanday ko'rinishda kerak. «Kunlar bo'yicha jadval shaklida, har kunga 40 daqiqa».
4. Cheklov — nimani hisobga olish kerak. «Kuniga 40 daqiqadan oshirmaslik, darslik mavzulariga tayanish».

Farqni ko'ring. Kuchsiz prompt: «Ingliz tilini qanday o'rganaman?» — javob umumiy bo'ladi, sizning sharoitingizga bog'lanmaydi. Kuchli prompt: «Men 10-sinf o'quvchiman, kuniga 30 daqiqa vaqtim bor, maqsadim bir yilda IELTS 6.0. Menga birinchi oylik mashq rejasi tuz: har kunga uchta kichik vazifa bilan» — javob sizning holatingizga moslashadi.

Yana bir foydali usul — davom ettirish: birinchi javobdan keyin «3-bandni kengaytir», «misollarni o'zbek tilida ber», «buni soddalashtir» kabi davomiy savollar bilan javobni o'zingizga moslaymiz. AI bilan ishlash — bir savol emas, muloqot.

Va bir ogohlantirish: prompt shunchaki aniq bo'lishi kerak, «jonday» yozilishi shart emas. Iltimos, xayrlashuv shart emas — vazifa va format aniq bo'lsa, javob shu darajada aniq keladi.

Amaliyot: uchta kuchsiz prompt yozib ko'ring (bir so'zli yoki juda umumiy), so'ng ularni to'rt qismlik shaklga o'tkazing. Har bir qayta yozilgan promptni AI xizmatiga bering va ikki javobning farqini yozib qo'ying.$txt$,
 420, false),
('ac3447bc-e824-4385-bc4e-44be8a84c057','a4c14909-5c51-433d-9c76-587a8aa0ae02',
 'AI javobiga tanqidiy baho berish',
 'Javobni qanday tekshirish va qanday savollar berishni o''rganamiz.',
 1,'text',
 $txt$Birinchi modulda AI javobi «boshlang'ich material» ekanligini aytdik. Bu darsda uni qanday tekshirishni tizimlashtiramiz — chunki tekshiruv bilan o'qigan javob xavfsiz, tekshiruvsiz o'qigan javob xavfli bo'lishi mumkin.

Qanday ma'lumotlar eng ko'p xato beradi:
- Raqamlar va statistika: son, foiz, sana. AI ularni «ishonchli eshitiladigan» shaklda beradi, lekin manba ko'rsatmaydi. Har raqamni rasmiy manbada tekshiring.
- Tarix va biografiya: sanalar, kim kimdir, kim nimani qilgan — xato tez-tez uchraydi va kimsaga shubha qilinmaydi.
- Qonun va qoidalar: imtihon qoidalari, hujjat tartibi, muddatlar — har doim rasmiy saytdan tekshiriladi.
- Kamdan-kam masalalar: keng tarqalgan mavzuda javob barqaror, noyob mavzuda xato ehtimoli oshadi.

Tekshiruv protokoli (uch qadam):
1. Javobdagi asosiy da'volarni ajratib oling: har javobda «da'vo» (haqiqat deb berilayotgan gap) va «uslub» (qanday qilish bo'yicha tavsiya) bor. Da'volarni tekshirish kerak, uslubni mantiq bilan baholash kerak.
2. Da'volarni mustaqil manbada solishtiring: rasmiy sayt, darslik, tanilgan ensiklopediya. AI javobiga «u buni bunday dedi» kifoya emas.
3. Shubhali joyda AI bilan davom eting: «bu raqamni qaysi manbaga asoslab berdingiz?», «boshqa javob ehtimoli bormi?» — AI o'z javobini batafsilashtirishi yoki noaniqligini tan olishi mumkin.

Muhim ko'nikma — «ishonchli eshitilish»ga qaramaslik: javob ravon yozilgan bo'lsa, miya uni to'g'ri deb qabul qilishga moyil. Ravonlik — tekshiruv o'rnini bosmaydi. O'zingizga oddiy qoidani o'rnatib qo'ying: bu javobdan biror narsa yozib olsam yoki amal qilsam — uni tekshirdimmi?

Amaliyot: oldingi darsda yozgan promptlaringizdan birining javobini oling va uch qadamli protokoldan o'tkazing. Da'vo, uslub va tekshirilgan/tekshirilmagan qismlarni ajratib yozing. Bir da'voni mustaqil manbada tekshirib, natijani yozib qo'ying: AI javobi to'g'ri chiqdimi, noto'g'ri chiqdimi, noaniq chiqdimi?$txt$,
 420, false),
('aa81ffe3-5679-48c6-ad8a-ed874aa877c3','cb491392-e314-4f66-8589-771df95de0cf',
 'Halollik: AI bilan qilinmaydigan ishlar',
 'Yordam va ko''chirish orasidagi chegarani aniqlaymiz.',
 0,'text',
 $txt$AI bilan ishlashda eng muhim masala — halollik. U yer ikki cho'qqa ajratiladi: bir tomonda o'rganishga yordam, ikkinchi tomonda o'z nomidan ko'chirish. Chegara oddiy: AI o'rganish jarayonida yordamchi bo'lsa — bu yordam; AI o'rganish jarayonini o'rnini bosib, natijani siz nomidan beradigan bo'lsa — bu ko'chirish.

Nimalar o'rganishga yordam:
- Tushunmagan mavzuni boshqacha tushuntirishni so'rash.
- Yozgan matningizni xatolar bo'yicha sharhlashni so'rash («qaysi gap aniq emas?»).
- Masalaning o'xshash yechimini misol sifatida ko'rish, so'ng o'z masalangizni o'zingiz yechish.
- Reja tuzishda, g'oyalar ro'yxatini yig'ishda yordam so'rash.

Nimalar ko'chirish hisoblanadi:
- Uy ishi yoki inshoni AIga yozdirib, o'z nomingizdan topshirish. Bu sizning o'z-o'zini aldashingiz: bahoning olasiz, bilim olmaysiz va imtihon kuni farq bilinadi.
- Imtihon davomida AI ishlatish — bu odatda qat'iy taqiqlangan va jiddiy oqibatlarga olib keladi.
- Testdagi tayyor javoblarni izlab topshirish — o'rganish jarayonini butunlay yo'q qiladi.

Nega bu sizga zarar? Chunki o'qishning maqsadi baholash emas — bilim. Hujjatda «5» olsangiz lekin mavzuni bilmasangiz, shu mavzu keyingi mavzuning asosi bo'lishi kerak edi. Poydevorsiz qavat — keyinchalik qulaydi. AI davrida ham testlar, suhbatlar va ish suhbatlari sizning o'z bilmogingizni tekshiradi.

Har bir o'quv muassasasi va imtihon markazining o'z qoidalari bor. Ularni rasmiy manbadan aniqlang va shu qoidalarga to'liq bo'ysuning. Qoidada AI ishlatishga ruxsat berilgan joyda ham qoidalar sharti bo'ladi (masalan, «AI yordamini ko'rsatib yozing») — ularni aniq bajaring.

Amaliyot: o'zingiz uchun «AI foydalanish qoidalari» ro'yxatini yozing: nimalarda AIga murojaat qilaman, nimalarni o'zim qilaman, qoidani so'radigim holatlar qaysilar. Ro'yxat 5-7 banddan iborat bo'lsin va uni ko'rinadigan joyga qo'ying.$txt$,
 360, false),
('24fdeb81-f99e-4512-8365-aa3c1d52a6fd','cb491392-e314-4f66-8589-771df95de0cf',
 'Shaxsiy ma''lumotlar va ehtiyot choralari',
 'Nimani yozmaslik kerakligini aniqlaymiz.',
 1,'text',
 $txt$AI xizmatiga yozgan gaplaringiz serverga yuboriladi va ko'pincha saqlanadi. Shu sababli yozishdan oldin bir qoida yodda tutiladi: AIga boshqa odamga ham gapirib qo'ysangiz bezovta bo'lmaydigan narsalarni yozing.

Yozmaslik kerak:
- Shaxsiy hujjat ma'lumotlari: passport seriyasi, JShShIR, manzil, telefon raqami.
- Parollar, kartalar, hisob ma'lumotlari — umuman hech qachon.
- Boshqalarning shaxsiy ma'lumotlari: sinfdosh yoki qarindoshning ismi va hujjat ma'lumotlari.
- Maxfiy hujjatlar: oilaviy, tibbiy yoki moliyaviy jihatlar shaklsiz tarzda ham zarur emas.
- Maktab yoki muassasa ichidagi maxfiy ma'lumotlar.

Chunki AI savoli: kerakli ma'lumot odatda shaxsiy ma'lumotni talab qilmaydi. «Imtihonimda qanday reja tuzaman» degan savolda muvaffaqiyat uchun maqsad, mavzular va vaqt kerak — ism va hujjat kerak emas. Shaxsiy ma'lumotsiz ham prompt to'liq ishlaydi.

Yana bir ehtiyot — fayllar va rasmlar: hujjatning bir qismi yoki rasm ichida shaxsiy ma'lumot bo'lishi mumkin. Yuborishdan oldin ko'rib chiqing.

Ovozli yozuv va telefon: AI bilan ovozli muloqot qilayotganda ham xuddi shu qoida yuritiladi — maxfiy gaplar ushbu kanal orqali aytilmaydi.

Va umumiy qoida: har qanday yangi xizmatdan foydalanishdan oldin uning rasmiy qoidalari (maxfiylik siyosati) bilan tanishib qo'ying. Boshqalarga tavsiya qilayotganda ham xuddi shu ehtiyot — o'zingiz ishlatgan xizmat qoidalari sizniki, do'stingizniki boshqacha bo'lishi mumkin.

Amaliyot: o'zingiz uchun uch savolli checklist yozing: «Bu ma'lumot men yoki boshqalar uchun shaxsiymi? U javob uchun zarurmi? U boshqa odam ko'rsa bezovta bo'lamanmi?» Checklistni qog'ozga yoki telefon note'iga yozib qo'ying va keyingi AI muloqotingizda qo'llang.$txt$,
 360, false),
('75b5c60a-c68d-4402-9555-353b5ff50fd9','cb491392-e314-4f66-8589-771df95de0cf',
 'AI davrida kasblar qanday o''zgaradi',
 'Vazifalar qanday o''zgarishini va sizga nima qolayotganini muhokamalaymiz.',
 2,'text',
 $txt$«AI hamma kasbni olib qo'yadimi?» — bu savol doim yer bo'ylab muhokama qilinadi. To'g'ri javod mavjud: ba'zi vazifalar avtomatlashadi, ba'zi kasblar o'zgaradi, yangi vazifalar paydo bo'ladi. Kengroq tartib:

Qanday vazifalar avtomatlashadi: takrorlanadigan, qoidaga to'liq bo'ysunadigan, matn va raqam bilan bog'liq vazifalar — oddiy yozish, tartiblash, shakl to'ldirish, oddiy xatolarni topish. Bu vazifalar odamlar uchun zerikarli bo'lgani kabi, dasturlarga ham oson.

Qanday kasblar o'zgaradi: kasbning bir qismi avtomatlashsa, kasbning o'zi yo'qolmaydi — vazifalari o'zgaradi. Masalan, tarjimonning bir qismi mashinaga o'tsa, tarjimonning ko'nikmalari tahrirlash, kontekstni aniqlash va madaniy moslashuvga o'tadi. Shifokor, muhandis, o'qituvchi kasblari ham vazifalarini AI yordamida qayta tuzayotgan bo'ladi — lekin mas'uliyat va qaror odamda qoladi.

Eng qimmatli ko'nikmalar qoladi:
- Tanqidiy fikr: AI javobini baholay oladigan odam — avtomatlashgan dunyoda eng zarur odam.
- Muloqot va ishonch: odamlar odam bilan ishlashni davom ettiradi — tushuntirish, tinchlantirish, kelishuv.
- Yangi o'rganish qobiliyati: kasblar o'zgarayotgan dunyoda eng kuchli ko'nikma — tez o'rganishning o'zi.

Shu sababli kasb tanlashda «AI yo'qotadimi?» degan savoldan ko'ra «bu kasbda AI yordamida kuchli ishlay olamanmi?» degan savol to'g'ri keladi. Platformadagi Kasb testi va AI Mentor shu mavzuda savollaringizga javob beradi — AI tahlil sahifasida test natijalaringiz asosida kengroq maslahat olasiz.

Bir ogohlantirish: «kelajak kasblari» haqida aniq raqamlar (qaysi yil qanday kasb yo'qoladi) ko'pincha taxmin. Bunday raqamlarni ko'rsangiz, manbasini so'rang va shubha bilan qabul qiling.

Amaliyot: siz qiziqtirgan sohada AI qaysi vazifalarni o'zgartirishi mumkinligi haqida qisqa yozuv yozing: qaysi vazifalar avtomatlashadi, qaysi ko'nikmalar qimmatlanadi va shu sohada o'qishni davom ettirish uchun nima o'rganish kerak. Bu yozuvni Kasblar sahifasidagi kartochkalar bilan solishtirib ko'ring.$txt$,
 420, false),
-- ===== Kurs 5: Ingliz tili: mustaqil o'rganish tizimi =====
('2fdc77ee-7645-4a7f-aec7-ab57b4ad9e01','f7054061-e715-41cf-bfd0-67c97b4561e0',
 'Maqsad va hozirgi darajani aniqlash',
 'Nima uchun o''rganayotganingizni va qayerdan boshlayotganingizni aniqlaymiz.',
 0,'text',
 $txt$Ingliz tilini «hamma bilishi kerak» deb o'rganish uzoq davom etmaydi — maqsad yo'qligi motivatsiyani o'chiradi. Bu darsda aniq maqsad va haqiqiy darajani aniqlaymiz, chunki mashq tizimi ana shu ikkisiga quriladi.

Maqsadni aniqlash. Nima uchun sizga ingliz tili kerak? Variantlar: universitetga o'qishga kirish va IELTS/CEFR sertifikati, kasbiy adabiyot va video darslar, sayohat va muloqot, ish imkoniyatlari. Har maqsad o'z yo'nalishini talab qiladi: IELTS uchun test formati va akademik lug'at, kasbiy maqsad uchun sohangiz matnlari, muloqot uchun tinglash va gapirish ustuvorlik. Maqsadingizni bir gapda yozing: «bir yil ichida IELTS 6.0 olish» yoki «texnik matnlarni lug'atsiz o'qiy olish».

Hozirgi darajani aniqlash. Ikki usul bor:
- Rasmiy test: bepul onlayn darajani aniqlash testlari (tanilgan til o'quv markazlarining rasmiy saytlarida bo'ladi) yoki mahalliy markazda test topshirish. Natija CEFR shkalasida (A1-C2) keladi.
- O'z-o'zini tekshirish: oddiy matnni o'qib tushundingizmi? Qisqa javobni eshitib tushundingizmi? O'zingiz haqingda 5 gapli gapira olasizmi? Bu savollarga javoblar darajani taxminiy aniqlaydi.

Ikkala natijani solishtiring: rasmiy test bitta sanada beradi, o'z-o'zini tekshirish kundalik holatni beradi. Farq katta bo'lsa — o'z-o'zini tekshirishga tayanib boshlang, uchinchi oyda yana rasmiy test topshirib o'sishni o'lchang.

Muhim qoida: haqiqiy darajani qabul qilish. A1 darajadagi o'quvchining B2 matn bilan o'qishni boshlashi — farovlash va tushunmaslik. Darajangizga mos material bilan boshlang — bu sust emas, bu to'g'ri yo'l. Daraja o'sadi va materiallar bilan o'sib borasiz.

Amaliyot: uchta yozuv tuzing: (1) maqsad gapingiz; (2) muddati; (3) hozirgi daraja (rasmiy yoki o'z-o'zini tekshiruv natijasi). Uchinchi oyning oxirigacha belgilangan sanada qayta o'lchash sanasini ham yozib qo'ying.$txt$,
 420, true),
('42b8c653-1983-4c14-b786-23dd66dde890','f7054061-e715-41cf-bfd0-67c97b4561e0',
 'Kunlik 30 daqiqa — kichik qadamlar tizimi',
 'Doimiylikni hajm ustun qilib qo''yishni o''rganamiz.',
 1,'text',
 $txt$Til o'rganishdagi eng katta xato — vaqti-vaqti bilan ko'p mashq qilish. Haftada bir marta 3 soat emas, har kuni 30 daqiqa — til uchun ancha samarali. Chunki miya eslab qolishni takror orqali o'rnatadi: oralar uzun bo'lsa, eslab qolingan so'zlar yo'qoladi.

Kunlik 30 daqiqani uch qismga bo'ling:
- 10 daqiqa lug'at: yangi so'zlar bilan kartochkalar (keyingi modulda batafsil).
- 10 daqiqa tinglash: darajangizga mos audio (keyingi modulda batafsil).
- 10 daqiqa faol ish: gapirish yoki yozish — ovoz chiqarib o'qish, qisqa matn yozish.

Har kuni uch qism ham bormi? Ha — bu tizimning mantiqi: har ko'nikma (eslab qolish, tushunish, faol ishlatish) o'z mashqini talab qiladi va ular almashtirilgan ko'nikma emas. Vaqt qisqasa, har qismni qisqartirib, uch qismni saqlab qoling.

Qachon va qayer? Aniq vaqt belgilang: «kechqurun ovqatdan keyin» yoki «ertalab maktabdan oldin». Aniq vaqt odatni quradi; «ertalab yoki kechqurun, qulay paytda» — odatning dushmani. Joy ham belgilang: stol, yo'lakda eshitish, uyqu oldidan o'qish — har mashqning o'z joyi bo'lsin.

Kuzatuv: kalendar yoki daftarda har kunni belgilang — bajarilgan kunlar zanjirini ko'rish kuchli motivatsiya vositasi. Bir kun o'tkazib yuborilsa — muhim emas, ikki kun ketma-ket o'tkazilmasin. Zanjirni uzilishidan qo'rqib «butunlay tashlab ketish» — eng katta yo'qotish; bir kunlik uzilish zanjirga zarar bermaydi.

Haftada bir kun «engil kun» bo'lsin: faqat sevimli video yoki qo'shiq eshitish bilan. Bu odatni charchatmay saqlaydi.

Amaliyot: o'z kunlik 30 daqiqa jadvalingizni yozing: qaysi soatda, qaysi uch qism, qayerda. Jurnalga yoki kalendarga bir hafta belgilang va bir hafta qo'llab ko'ring — hafta oxirida qaysi qism eng qiyin bo'lganini yozing, keyingi haftada uni moslashtirasiz.$txt$,
 420, false),
('02d4df28-924e-45e1-bf8f-cebc169d305b','ff894398-194a-4aea-abaf-d9e310feaa33',
 'So''zlarni eslab qolish: interval takrorlash',
 'So''zlarni uzoq eslab qolishning ilmiy usulini o''rganamiz.',
 0,'text',
 $txt$Yigirma so'zni bugun yod olgan o'quvchi bir haftadan keyin ularning ko'p qismini eslay olmaydi — bu oddiy tabiiy jarayon: eslab qolingan narsa vaqt o'tishi bilan kuchsizlanadi. Lekin eslab qolingan so'zni «yo'qolish boshlanishidan oldin» takror qilsangiz — u uzoqroq eslab qolinadi va keyingi takror oralig'i oshadi. Bu usul «interval takrorlash» deb ataladi va til o'rganishda eng kuchli vositadir.

Ishlaydigan interval jadvali (yangi so'z uchun):
1. Birinchi takror: o'rgangan kunning o'zida yoki ertasi kuni.
2. Ikkinchi takror: 3 kun o'tgach.
3. Uchinchi takror: bir hafta o'tgach.
4. Keyingi: ikki hafta, bir oy.

Har takroda so'z «eslay olaman» va «eslay olmayman» guruhlariga ajratiladi: eslay olmagan so'z oraliqni qisqartiradi, eslagan so'z keyingi oraliqga o'tadi. Shu tartibda so'zlar bir-ikki oyda uzoq muddatli xotiraga o'tadi.

Kartochka formati: bir tomonda inglizcha so'z, ikkinchi tomonda o'zbekcha tarjima emas — so'z ishlatilgan inglizcha gap. Chunki maqsad «tarjimani eslash» emas, so'zni gap ichida ishlatish. Gapni o'zingiz tuzsangiz — yanada kuchli, chunki yaratish eslab qolishni kuchaytiradi.

Vositalar: Anki kabi bepul dasturlar (kompyuter va telefon uchun bepul versiyalari bor) interval jadvalini avtomatik yuritadi. Qog'oz kartochkalar ham ishlaydi — kichik qutida uch bo'lim (har kuni / har hafta / oyda) bilan.

Har kunga qancha yangi so'z? 5-10 ta yangi so'z kifoya: yigirmata yangi so'z kuni takrori bilan birga kunlik 10 daqiqadan oshib ketadi va tizim buziladi. Kam, lekin doimiy — shu tamoyil til o'rganishda ishlaydi.

Amaliyot: 20 ta so'z tanlab kartochka tuzing (har kartochkada gap bilan) va jadvalni qo'llang: bugun, ertaga, 3 kundan keyin, bir haftadan keyin. Hafta oxirida yozib qo'ying: qaysi so'zlar uchta takroda «eslay olaman» darajasiga chiqdi.$txt$,
 420, false),
('42ec6530-f6f4-4a50-9d61-dca4f65a7b71','ff894398-194a-4aea-abaf-d9e310feaa33',
 'Grammatika: qoidani yodlash emas, naqshni mashq qilish',
 'Grammatikani gap ishlatish orqali o''zlashtirishni o''rganamiz.',
 1,'text',
 $txt$Ko'p o'quvchilar grammatika jadvalini yod oladi va gaplashganda ham bir qiya qiyin qiladi. Masala qoidada emas — mashq turida: grammatika «bilim» emas, «ko'nikma». Xuddi suzish kabi: qoidani bilib suza olmaysiz, suzib suzishni o'rganasiz.

Ishlaydigan yo'l — naqsh mashqi:
1. Bir grammatik naqsh tanlang: masalan, Present Simple (odatiy harakatlar).
2. Qoidani bir marta o'qiydilar — 2-3 daqiqa, jadval yodlanmaydi.
3. O'z hayotingiz haqingda shu naqsh bilan gaplar yozing: «I wake up at 7», «My school starts at 8:30». O'zingiz haqidagi gaplar eng kuchli mashq — ular shaxsiy va eslab qolinadi.
4. Gaplarni ovoz chiqarib o'qing va keyingi kunlar davomida takrorlang.
5. Naqshni yangi mavzuda qayta ishlatib ko'ring: do'stlaringiz haqingda, kun tartibi haqingda.

Bitta naqsh uchun 15-20 ta o'z gaplaringiz yozilgan bo'lsa — naqsh gaplash paytida o'zi keladi. Bu «miya naqshi» degan holat: siz qoidani eslab o'tirmaysiz, gap o'zi shu shaklda tuziladi.

Xatolardan qo'rqmang: gapirishda grammatik xato — til o'rganishning odatiy qismi, muvaffaqiyatsizlik belgisi emas. Xato qilmagan o'quvchi — gapirmagan o'quvchi. Xatolaringni yozib qo'ying (xatolar daftari g'oyasi matematika kursida ham bor) va haftada bir marta ko'rib chiqing — eng ko'p takrorlangan xato keyingi hafta mashq mavzusiga aylanadi.

Tartib ham muhim: bir vaqtda uchta zamir jadvali bilan kurashmang. Bir hafta — bitta naqsh. Keyingi hafta — yangi naqsh bilan yangi gaplar va oldingi naqshni davolash. Oyda to'rt naqsh — bu til jadvaliga qaraganda ancha ko'p natija.

Amaliyot: bitta naqsh tanlab (masalan, Present Simple) o'zingiz haqingda 15 gap yozing. Ularni ovoz chiqarib o'qing va ikkinchi kuni eslab qolganlarini yozib qo'ying — farqni ko'rasiz.$txt$,
 420, false),
('847fb845-cc0a-411a-bb62-d3b03f0e60bb','ff894398-194a-4aea-abaf-d9e310feaa33',
 'O''z mavzuingiz lug''ati',
 'Sohangizga bog''liq so''zlarni to''plashni o''rganamiz.',
 2,'text',
 $txt$Umumiy lug'at 3000 so'z bilan kundalik muloqotni qoplaydi — bu umumiy maqsad. Lekin sizning maqsadingiz o'ziga xos: agar tibbiyotga kirishmoqchi bo'lsangiz, tananing, kasalliklar va davolash so'zlari sizning matnlaringizda doim uchraydi; dasturchi bo'lishni xohlasangiz — texnologiya so'zlari. Bu darsda o'z sohangiz lug'atini to'playmiz.

Qanday tuziladi:
1. Sohangizni bitta gap bilan aniqlang: «tibbiyot», «dasturlash», «biznes», «dizayn».
2. Shu sohada eng ko'p o'qiydigan matn turini tanlang: yangiliklar, darslik, video darslar, texnik hujjatlar.
3. Shu turdagi 5-10 ta matnni o'qib, undan takrorlangan so'zlarni yozib oling: ular sohangizning asosiy lug'ati.
4. Har so'z uchun gap bilan kartochka tuzing (oldingi darsdagidek) va interval takrorlashga qo'shing.

Sohaviy lug'atning kuchi: umumiy lug'atni o'rganadigan o'quvchi har matnda yangi so'z ko'radi, sohaviy lug'atga ega o'quvchi matnning katta qismini tushunib, faqat yangi tushunchalarga e'tibor beradi. Shu farq «o'qish og'ir» va «o'qish yoqimli» hissi o'rtasidagi farqning asosiy qismi.

Imtihon maqsadida ham shu ishlaydi: IELTS Reading va Listening matnlarida mavzu doiralari takrorlanadi (ta'lim, ekologiya, texnologiya, sog'liqni saqlash). Shu mavzular bo'yicha lug'at yig'ish — testga tayyorgarlikning aniq qismi.

Qayerdan topish: sohangiz haqingda ingliz tilidagi oddiy yangiliklar, Vikipediyaning inglizcha bo'limi, YouTube'dagi darslik videolar — barchasi manba. Matnni tanlashda darajangizni saqlang: har jumlada uchta yangi so'z bo'lgan matn — daraja mos emas, har jumlada bitta yangi so'z — to'g'ri daraja.

Amaliyot: o'z sohangiz bo'yicha 30 so'zlik lug'at yozing (5 matndan yig'ilgan, takrorlanganlar). Ulardan gap bilan kartochkalar tuzing va interval takrorlash tizimingizga qo'shing. Bir haftadan keyin shu so'zlar bilan bitta matnni qayta o'qib, tushunishning qanday o'zgarganini yozib qo'ying.$txt$,
 360, false),
('895e4848-b2a7-4d76-9cd6-363a5fcb9de3','dde88047-7084-4f44-8fb0-1d30d2b7f54d',
 'Tinglash: oddiydan murakkabga',
 'Tinglashni bosqich bilan rivojlantirishni o''rganamiz.',
 0,'text',
 $txt$Tinglash — tilning «kirish eshigi»: tushunadigan odam gaplashishga osonroq o'tadi. Lekin tinglashning o'zi ham mashq talab qiladi va bu mashq bosqich bilan quriladi.

Bosqich 1 — sekin va aniq nutq. Yangi til uchun tili sekinlashtirilgan o'quv materiallari eng to'g'ri boshlanish: VOA Learning English yangiliklari va BBC Learning English darslari o'quvchilar uchun tayyorlangan, nutq sekin va aniq, matnlari ham beriladi. Bu ikkalasi ham bepul va rasmiy saytlarida mavjud.

Bosqich 2 — matn bilan tinglash. Audio tinglaymiz, so'ng matnini o'qib solishtiramiz: qayerda tushunmaganingiz ko'rinadi va shu joylar lug'atga qo'shiladi. Bu bosqich «eshtish» va «tushunish» orasidagi farqni ochadi: ko'p so'zlar sizga ko'rinadi lekin eshityda taniy olmaysiz — matn bilan solishtirish ana shu farqni yopadi.

Bosqich 3 — matnsiz tinglash. Tanish mavzudagi matnsiz qisqa audio: tushunishning umumiy mazmunini olish maqsadga ega — har so'zni tushunish talab qilmaydi. Native nutq (tez, tabiiy) shu bosqichda kirib keladi.

Ishlaydigan mashq usuli — uch marta tinglash:
1. Birinchi tinglash: umumiy mazmun — nima haqida gapirilyapti?
2. Ikkinchi tinglash: tafsilot — 3 ta aniq fakt eshiting va yozing.
3. Uchinchi tinglash: matn bilan — tushunmagan joylarni toping.

Kunlik 10 daqiqa tinglash kunlik 30 daqiqa rejangizning bir qismi — unga qo'shimcha «hobbiy tinglash» ham foydali: sevimli videolar, qo'shiqlar (so'zlari bilan) — bu majburiy emas, tilni «yoqimli muhit»ga aylantiradi.

Amaliyot: VOA Learning English yoki BBC Learning English'dan bir qisqa audio tanlab, uch marta tinglash mashqini bajaring. Birinchi va uchinchi tinglashdan keyingi tushunishni yozib qo'ying — farqni o'zingiz ko'rasiz. Shu audioni kunlik rejaga kiritib qo'ying.$txt$,
 420, false),
('47311a82-565d-4cae-9395-3de88cab7741','dde88047-7084-4f44-8fb0-1d30d2b7f54d',
 'Gapirish: ovoz chiqarib mashq',
 'Sheriksiz gapirish mashqlarini o''rganamiz.',
 1,'text',
 $txt$«Gapirish sherik kerak» — ko'p o'quvchining birinchi xato sababi. Sherik tabiiy foydali, lekin gapirishni o'rganishning birinchi bosqichi sheriksiz ham o'tadi: ovoz chiqarib mashq qilish — gapirishning yagona yo'li va u yolg'iz ham ishlaydi.

Sheriksiz mashqlar:
- Ovoz chiqarib o'qish: tanish matnni baland ovozda o'qish. Bu og'iz mushaklarini yangi tovushlarga o'rgatadi — til o'rganishning jismoniy qismi. Kuniga 5 daqiqa kifoya.
- O'zingizni yozib olish: telefonda o'zingiz haqingda 1 daqiqalik gap yozing, so'ng eshitib ko'ring. Birinchi eshitish har doim qiyin — bu odatiy holat. Uchinchi yozuvda o'z o'sishingizni eshitasiz.
- Kunni tavsiflash: nima qilyotganingizni o'zingizga gapirib bering («I am making tea now»). Bu g'alati ko'rinadi, lekin spontan gapirishni o'rgatadi — tayyor gaplarsiz gaplashish.
- Shadowing: audiodagi gapni deyarli birga takrorlash — nutq ritmini o'rgatadi.

Gapirishda ikki qoida: (1) Aniqroq gap «kichik gap» bilan boshlanadi — qisqa, oddiy gaplar; murakkab gap tuzishga urinish sustlik keltiradi. (2) So'zni bilmaganingizda pauza emas — boshqa yo'l bilan tushuntirish: «the thing you use for...». Bu ko'nikma real muloqotdagi eng zarurlardan biridir.

Sherik bilan mashq: sinfdosh bilan «til daqiqalari» shartnoma qilish (har kun 5 daqiqa faqat inglizcha gap), til klubi yoki onlayn muloqot guruhlari. Bunday sherikning foydasi — majburiy va real muloqot; natijada gapirish «mashq»dan «kerak» holatga o'tadi.

Xatolardan qo'rqish darsning asosiy dushmani: gapirish paytida grammatik xato qilgan o'quvchi muloqotni davom ettiradi va o'rganadi; xatodan qo'rqib jim qolgan o'quvchi mashq qilmaydi va o'rganmaydi. Gapirishning o'zi xatolarni kamaytiradi — teskari emas.

Amaliyot: bugun telefonda o'zingiz haqingda 1 daqiqalik gap yozib oling. Uch kun ketma-ket takrorlang (har kuni yangi mazmun bilan) va uchinchi yozuvni birinchisi bilan solishtiring: qaysi gaplar osonroq chiqdi? Bu natijani kunlik rejada kuzatib boring.$txt$,
 420, false),
('5d756b05-6f6d-4d7f-9d70-1e063edde319','dde88047-7084-4f44-8fb0-1d30d2b7f54d',
 'O''qish va yozishni birlashtirish',
 'O''qilgan matndan yozishni chiqarishni o''rganamiz.',
 2,'text',
 $txt$O'qish va yozish bir-birini quvvatlaydi: o'qilgan gaplarning naqshlari yozuvga ko'chadi, yozuv esa o'qilgan so'zlarni mustahkamlaydi. Shu sababli ularni bir mashqda birlashtirish — eng samarali til mashqlaridan biri.

Asosiy mashq — xulosa yozish (summarize): qisqa matnni o'qiysiz (yangilik, hikoya bo'lagi), so'ng uni o'z so'zlaringiz bilan 3-4 gapda inglizcha yozasiz. Bu mashqda uch ko'nikma birga ishlaydi: tushunish (matndan asosiy fikrni ajratish), lug'at (o'qilgan so'zlarni qayta ishlatish) va grammatika (o'z gaplarini tuzish).

Tartib:
1. Darajangizga mos qisqa matn tanlang: yangi boshlagan o'quvchi uchun 100-150 so'zlik oddiy matn, o'rta daraja uchun 200-300 so'zlik yangilik.
2. Birinchi o'qish: umumiy mazmun.
3. Ikkinchi o'qish: nazorat ostida — asosiy 3 fikrni belgilang.
4. Kitobni yoping va o'zingiz yozing: matndan nusxa ko'chirmang — o'z gaplaringiz bilan.
5. Yozuvni tekshirish: Cambridge'ning bepul Write & Improve xizmati yozgan matningizga daraja bo'yicha sharh beradi va bepul ishlaydi.

Yozuvda oddiy qoida: qisqa va to'g'ri — uzun va xato gaplardan yaxshiroq. Yozgan sari gaplar cho'ziladi — bu o'z-o'zidan bo'ladi, tezlashtirish shart emas.

O'qish darajasi: har jumlada 1-2 yangi so'z bo'lgan matn — to'g'ri daraja (2-moduldagi kabi). Har jumla «lug'at bilan o'qish» mashq emas — zeriktiradi va mazmunga e'tibor qolmaydi. Kunlik 10 daqiqalik faol ish o'rniga shu o'qish-yozish juftligini kunlik rejaga kiritish mumkin: bir kun o'qish-yozish, boshqa kun gapirish mashqi — almashib boradi.

Amaliyot: inglizcha qisqa yangilik matnini tanlab, yuqoridagi 5 bosqichni bajaring: o'qish, fikrlarni belgilash, kitobsiz xulosa yozish va tekshirish. Haftada ikki marta shu mashqni takrorlang va xulosalaringizni bir jildda saqlang — bir oydan keyin yozuvlaringiz o'zgarishini o'zingiz ko'rasiz.$txt$,
 360, false),
-- ===== Kurs 6: Matematika: mustaqil tayyorgarlik =====
('a916d7a3-b2b9-4691-a6e1-60cf76cc7098','d1339270-c1ce-44df-b65b-18153d18e933',
 'Darajani aniqlash: qayerdan boshlaymiz?',
 'Matematikadagi haqiqiy darajani aniqlashni o''rganamiz.',
 0,'text',
 $txt$«Matematikadan zaifman» — bu gap darsning maqsadi emas, undan ko'ra aniq savol kerak: qaysi bo'limda, nima darajada? Matematika uzluksiz quriladi: yangi mavzu eski mavzuning ustiga tushadi. Zaif joyni aniqlash — bu darsning asosiy ishi, keyingi darslar ana shu joyga quriladi.

Darajani aniqlash usuli — bo'limlar jadvali:
1. Asosiy bo'limlarni ro'yxatga yozing: arifmetika va sonlar, foizlar va nisbatlar, algebra (ifodalar, tenglamalar), funksiyalar, geometriya, trigonometriya, matnli masalalar. (Sinf dasturingizga qarab ro'yxatni moslang.)
2. Har bo'lim uchun 2-3 ta oddiy topshiriq tanlang: darslikning shu bo'limdagi o'rta daraja masalalaridan.
3. Har topshiriqni vaqt cheklovisiz, sokin muhitda yeching va yechimni yozing — faqat javob emas.
4. Har bo'limni baholang: «erkin yechaman», «qiyinchilik bor», «nima qilish kerakligini eslay olmayman».

Jadvalni tuzgandan keyin uch guruh bo'ladi: erkin bo'limlar, qiyinchilikli bo'limlar va eslab qilinmagan bo'limlar. Ish tartibi shu yerdan kelib chiqadi: eslab qilinmagan bo'limlar eng avval — ular keyingi mavzular uchun poydevor; keyin qiyinchilikli bo'limlar; erkin bo'limlar faqat takror rejasi bilan saqlanadi.

Muhim ogohlantirish: «eslay olmayman» bo'limlarda kitobdan qoidani o'qib «endisoni bilaman» deb hisoblamang — qoidani o'qish bilan masala yechish orasida katta farq bor. Keyingi darslarda ana shu farqni yopish tizimi bor: masalani yechish bilan asoslash (2-modul).

Darajani aniqlash jarayoni qiyin his qilinishi mumkin — bu oddiy holat va uni «o'zim juda zaif ekanman» deb talqin qilmang. Jadval sizga «zaifman» emas, «mana shu uch bo'limda mashq kerak» degan aniq xaritani beradi. Aniq xarita bilan ishlash «hamma narsani qayta o'qish»dan ancha samarali.

Amaliyot: yuqoridagi bo'limlar jadvalini tuzing (kamida 5 bo'lim), har bo'limni uch guruhdan biriga yozing va qiyinchilik bor bo'limlar uchun aniq mavzularni yozing: «tenglamalarda kasrlar» kabi aniq shaklda. Bu xarita keyingi darslarda ishlatiladi.$txt$,
 420, true),
('fd4543f9-e6a5-431e-8569-f7f0a985fb2a','d1339270-c1ce-44df-b65b-18153d18e933',
 'Asosni mustahkamlash: formulalar yodlash emas, tushunish',
 'Formulalarni kelib chiqishi bilan o''zlashtirishni o''rganamiz.',
 1,'text',
 $txt$Matematikada eng ko'p uchraydigan mashq usuli — formulalarni yod olish. Bu usul qisqa muddatda ishlaydi: test oldida formulalar eslab qolinadi, lekin bir oydan keyin yo'qoladi va murakkab masalada formula «qachon ishlatiladi» savoliga javob bermaydi. Ishlaydigan usul — formulani kelib chiqishi bilan tushunish.

Misol: kvadrat tenglamaning diskriminant formulasi. Yodlanganda u «qoida» — qachon ishlatish va nima degani noaniq. Kelib chiqishini tushunilganda (tenglamani to'liq kvadratga aylantirishda paydo bo'ladi) u «mantiq»ga aylanadi: diskriminant nol bo'lsa — bir ildiz, chunki kvadrat nolga teng; manfiy bo'lsa — ildiz yo'q, chunki kvadrat manfiy bo'lmaydi. Ana shu mantiqni bilgan o'quvchi formulani yodlashni unutgan holatda ham natijani chiqarib oladi va masalada qanday javob kutishni biladi.

Ishlaydigan usul — formula daftari:
1. Har formulani o'zingiz yozing (tayyor jadvaldan ko'chirmang — o'z qo'lingiz bilan yozilgan yozuv kuchli eslab qolinadi).
2. Formula yoniga «bu qanday paydo bo'lgan» degan bir gap yozing.
3. Uchinchisiga «qachon ishlatiladi» degan bir gap: qanday masalada ushbu formula chiqadi.
4. Uchinchiga bir oddiy misol.

Bu to'rt qator formulani jadvaldan ko'chirmaydi — uni tushunish vositasiga aylantiradi. Daftar haftada bir marta ko'rib chiqiladi va yangi mavzular bilan o'sadi.

Ta'riflarga ham xuddi shu e'tibor: «nisbat», «foiz», «funksiya» ta'riflarini aniq bilish masalaning mazmunini ochadi. Ko'p «qiyin» masalalar aslida ta'rifni bilmaslikdan qiyin bo'lib qolgan. Ta'rifni o'qiganingizda o'zingizning gaplaringiz bilan bir misol yozing — ta'rif o'zlashtirilgan deb shu holatda hisoblanadi.

Amaliyot: o'zingiz eng ko'p ishlatadigan 10 ta formulani formula daftari shaklida yozing: formula, kelib chiqishi bir gapda, qachon ishlatilishi bir gapda va bir oddiy misol. Keyingi haftada shu daftarni ikki marta ko'rib chiqib, formulalarni eslab yozib ko'ring — qaysilari eslab qolinadi, qaysilari yana kitobga qaytariladi.$txt$,
 420, false),
('558eb0ee-b183-458e-a4cb-e006dd118677','924797a1-7648-4eae-b386-b38f2d61422b',
 'Masalani bosqichma-bosqich yechish',
 'Yechim tizimini o''rnatishni o''rganamiz.',
 0,'text',
 $txt$«Masalani ko'rsam qayerdan boshlashni bilmayman» — bu holatning sababi tajriba yetishmasligi emas, tizim yo'qligi. Tajribali odam ham masalani «juda bilib» yechmaydi — u o'zining yechish tartibiga tayanadi. Bu darsda ana shu tartibni o'rnatamiz.

Yechishning besh bosqichi:
1. Ikki marta o'qish: birinchi o'qishda umumiy holat, ikkinchi o'qishda aniqlar (sonlar, shartlar).
2. Nima berilgan, nima so'ralgan: ikkisini alohida yozing. Masalaning so'ralgan javobi ko'p o'quvchi tomonidan birinchi o'qishda yo'qoladi — «o'rtacha tezlikni top» degan gap «tezlikni top»ga aylanadi.
3. Reja: qaysi tushuncha yoki formulalar bu masalaga mos keladi? Reja bir-ikki gap bo'lishi mumkin: «avval umumiy yo'lni topaman, so'ng vaqtaga bo'laman».
4. Yechish: har qadam yoziladi. Faqat javob emas — qadamlar yozilgan bo'lsa, xato topish oson va yechim o'z-o'zidan o'rganiladigan shaklga keladi.
5. Tekshirish: javob masala mazmuniga mosmi? Manfiy uzunlik, 200% o'sish kabi absurd javoblar — yechimda xato borligi belgisi. Agar vaqt bo'lsa — javobni boshqa usul bilan tekshirish eng kuchli tekshiruv.

Bu tartibning yana bir foydasi: bir masalani bir necha usul bilan yechib ko'rish. O'rtacha darajadagi bitta masalani ikki usul bilan yechish — besh ta oddiy masaladan ko'proq o'rgatadi, chunki usullarning o'xshashliklari va farqlari ko'rinadi.

Va muhim kuzatish: «qiyin masala» ko'pincha uch bosqichli oddiy masalalar zanjiri: bitta katta reja emas — kichik qadamlar. Masalaning uzun shartidan qo'rqmang: uzun shart ko'pincha ko'p berilgan ma'lumot degani, qiyinlik emas.

Amaliyot: besh ta masalani yuqoridagi besh bosqich tartibida yeching va har qadamni yozib boring. Yechimda qaysi bosqich eng ko'p vaqt olishini yozib qo'ying — keyingi darslarda ana shu bosqichni tezlashtirish ustida ishlanadi.$txt$,
 420, false),
('e74ccd15-bdc8-45bb-86e8-bb81c09a1cdd','924797a1-7648-4eae-b386-b38f2d61422b',
 'Xatolar daftari — eng kuchli vosita',
 'Xatolarni tizimli yig''ishni o''rganamiz.',
 1,'text',
 $txt$Xatolar daftari — matematikada eng kuchli va eng kam ishlatiladigan vosita. Mantiq oddiy: sizning o'sishingiz sizning xatolaringiz yo'qolishi bilan o'lchanadi, shu sababli xatolaringiz sizning eng qimmatli o'quv materialingizdir — ular shaxsiy va boshqaning xatolariga o'xshamaydi.

Xato turlari:
1. Bilmaganlik: mavzu yoki usul yo'q. Bu mavzuni o'rganish kerakligi belgisi.
2. Dikkatsizlik: bilasiz, lekin belgi yo'qolgan, kasr tartibi buzilgan, shartni noto'g'ri o'qigan. Bu e'tibor mashqi kerakligi belgisi — mavzu emas.
3. Vaqt: javobni yakunlab bo'lmagan. Bu vaqt rejasi bilan bog'liq — mavzu emas.

Uch tur alohida saqlanadi, chunki ularning yechimi boshqacha: birinchisi o'rganish, ikkinchisi mashq tartibi, uchinchisi vaqt rejasi. «Barcha xatolar bir xil» degan qarash ishlamaydi.

Daftar formati — har xato uchun to'rt qator:
1. Masalaning mazmuni (qisqa yozilsa yetadi).
2. Noto'g'ri yechim siz qayerda noto'g'ri qildingiz.
3. To'g'ri yechim (yozilgan shaklda — keyin ko'rib chiqish uchun).
4. Xato sababi va qoidasi: «kasrli tenglamalarda umumiy maxrajni boshida yozaman» kabi aniq qoida shaklida.

Daftar ishlash tartibi: haftada bir marta xatolar daftarini ko'rib chiqing va o'sha haftadagi xato masalalarini yana bir marta yechib ko'ring (shu masalalarni eslab yechish — masalaning o'zini eslab qolishdan kuchli ko'nikma). Ikki haftadan keyin qayta yechilganda to'g'ri chiqqan masalalar daftarda «yopilgan» deb belgilanadi.

Bu tizim natijasi ko'rinadi: bir oyda «dikkatsizlik» xatolari sezilarli kamayadi (chunki ularning qoidalari odatga aylanadi) va «bilmaganlik» xatolari aniq mavzular ro'yxatiga aylanadi — siz qayerda o'sish kerakligini aniq bilasiz.

Amaliyot: bugundan xatolar daftari boshlang: formatni tuzib, oxirgi haftadagi 3 ta xatoni to'rt qatorli shakl bilan yozing. Har xato uchun «qoida» gapini aniq yozing — bu gap keyingi mashqlarda sizning qoidangiz bo'ladi.$txt$,
 420, false),
('1850ec33-f182-451f-9ec9-964db134f9f2','17e89ac7-e935-4630-b926-7ff3b599f9d3',
 'Kunlik mashq va haftalik takror',
 'Uzluksiz o''sish rejasi qurishni o''rganamiz.',
 0,'text',
 $txt$Matematikada hajm emas, doimiylik natija beradi: haftada bir marta besh soat o'tirib yechishdan ko'ra, har kuni 40 daqiqa ancha samarali. Chunki masala yechish ko'nikma — ko'nikma esa muntazam mashq bilan o'sadi va uzilish bilan kuchsizlanadi.

Kunlik 40 daqiqani bo'lish:
- 15 daqiqa yangi mavzu yoki qiyin bo'lim: bo'limlar xaritasidagi zaif joylaringiz.
- 15 daqiqa oddiy masalalar: allaqachon o'zlashtirgan mavzular — tezlik va aniqlik mashqi.
- 10 daqiqa xatolar daftari: oldingi xatolar qoidalarini ko'rib chiqish.

Haftalik takror: eslab qolish vaqt bilan kuchsizlanadi — matematikada ham shu qoida. Shu sababli haftada bir marta eski mavzular aralashmasi yechiladi: 2-3 hafta oldin o'zlashtirilgan mavzudan masalalar. «Aralash» muhim: bitta mavzuning 20 masalasini ketma-ket yechish mavzuni eslab qoladi, lekin testdagi mavzular aralash kelganda qiyinlik paydo bo'ladi. Aralash mashq — haqiqiy test sharoitiga eng yaqin mashq.

O'sishni kuzatish: har hafta oxirida bir necha qator yozing: qaysi bo'limda yechim tezlashdi, qaysi xato turi kamaydi, qaysi mavzu hali qiyin. Bu kuzatuv ikki maqsadga xizmat qiladi: o'sishni ko'rasiz (motivatsiya) va rejangizni moslashtirasiz (keyingi hafta qayerga e'tibor).

Va reja bo'yicha bir ogohlantirish: kunlik mashqni ortiqcha kengaytirmang. 40 daqiqa doimiy bajariladigan rejadir; 2 soatlik reja uch kun bajarilib, to'rtinchi kuni tashlanadi. Reja «bajariladigan» darajada qoladi — o'sish shu yerdan keladi. Vaqt ko'psa — mashqni qiyinlashtiring, hajmini oshirmang.

Amaliyot: ikki haftalik mashq rejasi yozing: har kun uchun uch qism va hafta oxiriga aralash takror. Kalendar belgilang va ikki hafta davomida bajarilgan kunlarni belgilab boring — hafta oxirida o'sish kuzatuv yozuvini yozing.$txt$,
 420, false),
('12aba783-67e7-46a4-b566-db08aa163ecf','17e89ac7-e935-4630-b926-7ff3b599f9d3',
 'Resurslar va o''z-o''zini tekshirish',
 'Bepul manbalar va o''z natijasini o''lchashni o''rganamiz.',
 1,'text',
 $txt$Mustaqil tayyorgarlikda ikki savol doim bor: nimalardan o'qish va natijamni qanday bilaman? Bu darsda ikkisini ham tartibga solamiz.

Manbalar (haqiqiy, bepul):
- Sinf dasturingizning darsligi — asosiy manba: test shu dastur asosida quriladi. Darslikdagi masalalar bilan ishlash «xaridor o'quvchisi» kitoblaridan samarali.
- Khan Academy — bepul onlayn darslar va mashqlar (ingliz yoki rus tilida): tushunmagan mavzuni video bilan ko'rib, mashq topshiriqlarini bajara olasiz.
- O'tgan yillardagi sinov topshiriqlari — rasmiy manbadan olingan nusxalar: test formatiga moslashuvning eng yaqin vositasi. Rasmiy manbadan olinganiga ishonchingiz komil bo'lsin — internetda noto'g'ri javobli «testlar» ko'p.
- O'qituvchi va sinfdoshlar: tushunmagan joyda savol berish — mustaqil ishlashning bir qismi, undan salbiy emas.

O'z-o'zini tekshirish tartibi:
1. Haftada bir marta vaqt bilan mashq: masalalar ro'yxatini vaqt qo'yib yeching — testdagi vaqt holatiga yaqin sharoit.
2. Natijani yozing: to'g'ri javoblar soni, qaysi mavzuda xatolar.
3. Natijani xatolar daftari bilan bog'lang: yangi xatolar daftarga tushadi.
4. Bir oyda bir marta bo'limlar xaritasini yangilang: qaysi «qiyin» bo'lim «erkin» guruhga o'tdi?

O'z-o'zini tekshirishda muhim ogohlantirish: bir mashqning yomon natijasi — maslahat, hukm emas. Natija emas, natijalarning yo'nalishi o'sishni ko'rsatadi: uch haftalik natijalar ko'tarilib ketyaptimi — tizim ishlayapti; turg'un bo'lsa — reja yoki mashq turida moslashuv kerak.

Va bir zarur qoida: rasmiy imtihon qoidalarini har doim rasmiy manbadan tekshiring — imtihon formati, fanlar va ball tizimi o'zgarishi mumkin. Platformadagi «Testga tayyorgarlik» kursida strategiya va reja masalalari kengroq yoritilgan.

Amaliyot: o'z resurs ro'yxatingizni yozing (darslik, Khan Academy mavzusi, o'tgan yil topshiriqlari manbasi) va haftada bir marta vaqt bilan mashq sanasini belgilang. Bir oyda bir marta bo'limlar xaritasini yangilash kalendarga yoziladi.$txt$,
 360, false),
('89bb5e55-875c-4de0-a676-5d0b0572d7e3','17e89ac7-e935-4630-b926-7ff3b599f9d3',
 'Motivatsiya va uzoq muddatli reja',
 'Uzoq yurishda davom etish tizimini quramiz.',
 2,'text',
 $txt$Matematikada tayyorgarlik uzoq yurish — bir necha oy. Shu yo'lda eng katta xavf bilim emas, motivatsiya: boshlanishda ishtiyoq baland, ikki-uch haftadan keyin natija sekin his qilinadi va mashq sustlashadi. Bu darsda uzoq yurishni qo'llaydigan tizimni quramiz.

Uch asosiy vosita:

1. Kichik muddatli belgilar. «Oy oxirigacha algebra bo'limini tugataman» degan belgi — bitta katta maqsadga qaraganda kuchli, chunki uni bajarish ko'rinadi va bajarilganda «tugadi» hissi beriladi. Har hafta bitta kichik belgi yozing va bajarilganda belgilang.

2. O'sish kuzatuvi. Natijalar daftarini ko'rib chiqing: birinchi haftadagi natija va joriy haftadagi natija. O'sish sekin — bu odatiy holat, lekin sekin o'sish nolga qaraganda katta farq. O'sishni ko'rsatadigan daftar — eng kuchli motivatsiya vositasi, chunki u «men o'rganayapman» degan hisni emas, fakt ko'rsatadi.

3. Sust davrlarga reja. Sustlik keladi — bu odatiy holat va reja bo'lmasa, sustlik «butunlay tashlab ketish»ga aylanadi. Sust davri uchun qisqa reja: kunlik 15 daqiqalik engil mashq (faqat oddiy masalar) bir hafta. Bu davomiylikni saqlaydi va to'liq uzilishni oldini oladi. Keyin hajm qayta oshiriladi.

Yana bir muhim narsa — taqqoslash yo'nalishi: o'zingizni boshqalar bilan emas, o'zingizning o'tgan holatingiz bilan solishtiring. Boshqalar bilan taqqoslash — motivatsiyaning eng tez yo'qotiladigan yo'li, chunki boshqalarning boshlanish sharti sizniki bilan farq qiladi. O'tgan o'zingiz — adolatli taqqoslash va u doim o'sishni ko'rsatadi.

Va oxirgi gap: matematika qobiliyat emas, mashq natijasi. «Matematikaga qobiliyatim yo'q» degan gap — odatda «menda poydevor yo'q edi, endi uni qurib boraman» degan gapning noto'g'ri shakli. Poydevorni qurish tizimi — shu kursning barcha darslari va uni qurgan o'quvchi natijani ko'radi.

Amaliyot: uch haftalik uchta kichik belgi yozing (har hafta bitta, aniq: «kasrli tenglamalardan 10 masala yechaman» shaklida) va sust davri uchun 15 daqiqalik engil reja yozib qo'ying. Belgilar bajarilganda kalendarda belgilang — kuzatuvda o'sishni ko'rasiz.$txt$,
 360, false);

-- ===== Kurs 2'ga qo'shimcha: Video darslar (YouTube) =====
-- O'zbek tilidagi ochiq video darslar: har bir link oEmbed bilan tekshirilgan
-- (video mavjud, sarlavha va kanal aniqlangan), davomiyligi sahifadan olingan.
-- Mualliflar dars tavsifida ko'rsatiladi — manba yashirilmaydi.
INSERT INTO course_modules (id, course_id, title, description, order_index) VALUES
('8250646a-5755-4a81-a216-1ac58880ebef','e24fa831-09b5-4705-a2d4-69eaf425085f',
 'Video darslar (YouTube)',
 'Dasturlash bo''yicha o''zbek tilidagi ochiq video kurslar. Har bir video YouTube''da ommaviy joylashgan — muallif va kanal nomi dars tavsifida ko''rsatiladi.',3);

INSERT INTO lessons (id, module_id, title, description, order_index, content_type, text_content, video_url, video_duration, is_preview) VALUES
('e84a1923-9542-4ff9-bce6-b6550067186f','8250646a-5755-4a81-a216-1ac58880ebef',
 'Dasturlash nima? — kirish video darsi',
 $txt$Abdurahmon Rashidov (Python dasturchi) kanalining «Dasturlash asoslari (Algoritmlar)» kursidagi kirish darsi: dasturlash nima va uni o'rganishni nimadan boshlash kerak. Video YouTube'da ommaviy joylashgan.$txt$,
 0,'video','',
 'https://www.youtube.com/watch?v=SccU-JvNxiY',
 711, true),
('61954155-1f15-49c2-8e2b-cabeb4aa944f','8250646a-5755-4a81-a216-1ac58880ebef',
 'HTML asoslari — Khan Academy Uzbek video darsi',
 $txt$Khan Academy Uzbek kanalining «HTML/CSS asoslari: veb sahifalar yasash» kursidan boshlang'ich dars: HTML tushunchalari, teglar va veb-sahifa tuzilishi bilan tanishuv.$txt$,
 1,'video','',
 'https://www.youtube.com/watch?v=3-Ix7vsGCR4',
 786, true),
('84f3075d-714c-44a1-8ba9-5b6c40df5f1e','8250646a-5755-4a81-a216-1ac58880ebef',
 'HTML to''liq kurs — Mohirdev video kursi',
 $txt$Mohirdev kanalining «HTML o'zbek tilida (4+ soat)» to'liq kursi: HTMLni noldan to'liq o'rganish istaganlar uchun. Kurs materiallari mohirdev.uz saytida ham bepul joylashgan.$txt$,
 2,'video','',
 'https://www.youtube.com/watch?v=xwaA2R7vJm8',
 15733, true),
('fbb1211e-82c9-48b7-bd41-57e9b19599dd','8250646a-5755-4a81-a216-1ac58880ebef',
 'JavaScript to''liq amaliy kurs — Samar Badriddinov',
 $txt$Samar Badriddinov kanalining «JavaScript to'liq amaliy kurs»i: JS asoslaridan amaliy loyihalargacha. Uzun kurs — bo'lib-bo'lib ko'rish tavsiya etiladi.$txt$,
 3,'video','',
 'https://www.youtube.com/watch?v=Teng_nQncpg',
 42506, true),
('66187adf-4c6a-4a1c-a705-05162c9921bf','8250646a-5755-4a81-a216-1ac58880ebef',
 'Python to''liq kurs — Azamat (Dasturlash yo''li)',
 $txt$«Azamat — Dasturlash yo'li» kanalining «Python to'liq kurs»i (5 soat, 4K): Pythonni noldan o'rganish istaganlar uchun to'liq video kurs.$txt$,
 4,'video','',
 'https://www.youtube.com/watch?v=IIWyDVVQuoo',
 17332, true);

COMMIT;
