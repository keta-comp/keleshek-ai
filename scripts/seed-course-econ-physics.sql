-- Shaxsiy moliya va fizika kurslari: bepul kutubxonaga qo'shiladigan to'liq matn darslar.
-- Barcha raqamlar shartli namuna: real bank stavkalari, narxlar, soliq yoki qonun
-- raqamlari berilmaydi; investitsiya maslahati yo'q. Fizika misollari SI birliklarida
-- yozilgan va har bir hisob-kitob qayta tekshirilgan.
-- Reyting/sharh/akkaunt raqamlari ixtiro qilinmagan (NULL/0 qoladi).
-- Muallif: platforma egasining profili (keyin haqiqiy o'qituvchiga o'tkazilishi mumkin).
-- Idempotent: shu uuid'li yozuvlar avval o'chiriladi, keyin qo'shiladi.

BEGIN;

DELETE FROM lessons WHERE module_id IN (
  'ca967619-b952-4519-8efd-178f0565f9cd','15f7adaf-913c-44c5-b4de-ee7cc2c9ab9f','acbc1290-f380-4e7d-bc73-3e626434ee8c',
  '25fc239f-3419-4568-9222-dfd768928479','694dea3e-8f33-4f78-bd71-72e62ca49674','40f54f19-751f-4783-9599-db51e91a2c90'
);
DELETE FROM course_modules WHERE course_id IN (
  'ec729246-0a97-45d5-aff5-45b40ecc9550','7e2d4025-a743-4062-a092-6655456d7fc1'
);
DELETE FROM courses WHERE id IN (
  'ec729246-0a97-45d5-aff5-45b40ecc9550','7e2d4025-a743-4062-a092-6655456d7fc1'
);

INSERT INTO courses (id, teacher_id, title, description, category, price, is_free, has_certificate, status, moderation_status) VALUES
('ec729246-0a97-45d5-aff5-45b40ecc9550','160a6012-e5a4-4854-afac-d22f1969de3b',
 'Shaxsiy moliya va iqtisodiy savodxonlik',
 'O''z pulingiz bilan tartibli ishlashni o''rganasiz: daromad va xarajat balansini yuritish, byudjet tuzish, maqsad qo''yib jamg''arma yig''ish, foiz va inflyatsiyaning ma''nosini tushunish, kreditning to''liq narxini hisoblash va xavflarni baholash. Kursda faqat umumiy tamoyillar va shartli raqamli namunalar beriladi — hech qanday bank, mahsulot yoki investitsiya tavsiyasi yo''q.',
 'Iqtisodiyot', 0, true, true, 'published', 'approved'),
('7e2d4025-a743-4062-a092-6655456d7fc1','160a6012-e5a4-4854-afac-d22f1969de3b',
 'Fizika: qonunlar va masala yechish strategiyasi',
 'Fizikani yodlab emas, yechib o''rganamiz. Har darsda bitta yechish algoritmi ishlaydi: berilgan va noma''lumni yozish → formulani tanlash → SI birliklariga keltirish → hisoblash → javobni mantiqan tekshirish. Kinematika, Nyuton qonunlari, ish va energiya, impuls, Om qonuni, optika va to''lqinlar — har mavzuda to''liq yechilgan misollar bilan.',
 'Fizika', 0, true, true, 'published', 'approved');

INSERT INTO course_modules (id, course_id, title, description, order_index) VALUES
('ca967619-b952-4519-8efd-178f0565f9cd','ec729246-0a97-45d5-aff5-45b40ecc9550','Daromad, xarajat va byudjet','Balansni ko''rish, reja tuzish, xarajatni kuzatish va jamg''arma maqsadini qo''yish',0),
('15f7adaf-913c-44c5-b4de-ee7cc2c9ab9f','ec729246-0a97-45d5-aff5-45b40ecc9550','Pulning vaqti: foiz va inflyatsiya','Sodda va murakkab foiz, inflyatsiyaning xarid qobiliyatiga ta''siri',1),
('acbc1290-f380-4e7d-bc73-3e626434ee8c','ec729246-0a97-45d5-aff5-45b40ecc9550','Kredit, xavf va shaxsiy reja','Kreditning to''liq narxi, sug''urta mantig''i va bitta sahifadagi moliyaviy reja',2),
('25fc239f-3419-4568-9222-dfd768928479','7e2d4025-a743-4062-a092-6655456d7fc1','Harakat va kuch','Yechish algoritmi, kinematika, erkin tushish va Nyuton qonunlari',0),
('694dea3e-8f33-4f78-bd71-72e62ca49674','7e2d4025-a743-4062-a092-6655456d7fc1','Ish, energiya va impuls','Kuch ishi, quvvat, kinetik va potensial energiya, impulsning saqlanishi',1),
('40f54f19-751f-4783-9599-db51e91a2c90','7e2d4025-a743-4062-a092-6655456d7fc1','Elektr, optika va to''lqinlar','Om qonuni va zanjirlar, elektr quvvati, yorug''lik qonunlari, tovush to''lqinlari',2);

INSERT INTO lessons (id, module_id, title, description, order_index, content_type, text_content, video_duration, is_preview) VALUES
-- ===== Kurs 1: Shaxsiy moliya va iqtisodiy savodxonlik =====
('f445f1b9-be96-40e9-a9b9-1e1436dee804','ca967619-b952-4519-8efd-178f0565f9cd',
 'Daromad va xarajat balansi: birinchi qadam',
 'Ikkita raqam orasidagi farqni ko''rishni va uni yozib borish odatini boshlaymiz.',
 0,'text',
 $txt$Moliyaviy tartib bitta oddiy savoldan boshlanadi: oyiga qancha pul tushadi va qanchasi chiqib ketadi? Bu ikki raqam orasidagi farq balans deyiladi. Balans musbat bo'lsa — jamg'arma qilish imkoni bor. Manfiy bo'lsa — har oy qarz ortib boradi. Nolga teng bo'lsa — birinchi kutilmagan xarajatda balans avtomatik manfiyga o'tadi, chunki zaxira yo'q.

Balansni yuritishning eng sodda shakli — uch ustunli ro'yxat: sana, miqdor, tushuntirish. Ro'yxatni telefon daftarchasida ham, qog'ozda ham yuritish mumkin, muhimi — to'xtamaslik. Ikki-uch kunlik yozuv hech narsani ko'rsatmaydi: xarajatning katta qismini odamlar eslay olmaydi, chunki ular kichik va takrorlanadigan xarajatlar. To'liq oy yozsangiz, haqiqiy tasvir chiqadi.

Shartli namuna ko'rib chiqaylik. Oylik daromad 9 000 000 so'm. Bu va keyingi barcha raqamlar faqat mashq uchun olingan namuna — o'z raqamlaringizni qo'ying. Doimiy xarajat (yashash joyi, transport, aloqa) 55 foiz: 9 000 000 × 0,55 = 4 950 000. O'zgaruvchi xarajat (kiyim-kechak, ko'ngilochar, qo'shimcha xaridlar) 25 foiz: 9 000 000 × 0,25 = 2 250 000. Jamg'armaga 20 foiz: 9 000 000 × 0,20 = 1 800 000. Tekshirish: 4 950 000 + 2 250 000 + 1 800 000 = 9 000 000 — hech qanday qism «yo'qolmagan». Har oy 1 800 000 jamg'arma qilinganda bir yil yakunida 1 800 000 × 12 = 21 600 000 bo'ladi.

Keng tarqalgan xatolar (uchta):
1) Butun daromadni «sarflash mumkin» deb hisoblash. Daromad avval majburiyatlarga, keyin istaklarga bo'linadi.
2) Yillik yoki mavsumiy xarajatlarni umuman hisobga olmaslik. Yechim oddiy: yillik summani 12 ga bo'lib, har oy ajratib qo'yish.
3) Shaxsiy va oilaviy pulni bitta qopda aralashtirish — hisob yo'qoladi va janjal ko'payadi.

Amaliyot: yetti kun davomida har bir tushgan va chiqqan pulni yozing. Hafta oxirida jami daromad, jami xarajat va ularning farqini hisoblab yozib qo'ying — bu — sizning birinchi balansingiz, u keyingi barcha darslarda asos bo'ladi.$txt$,
 540, true),
('f09bdcce-771b-488f-a3e0-126a71c687e1','ca967619-b952-4519-8efd-178f0565f9cd',
 'Byudjet tuzish: uch savol usuli',
 'Rejani juda qattiq qilmasdan, ishlaydigan byudjet tuzamiz.',
 1,'text',
 $txt$Byudjet — bu kelajakdagi xarajatlarni bugun taqsimlash. Ko'pchilik uni «o'zini qiynash» deb hisoblaydi va bir haftada tashlab qo'yadi. Sabab — reja haddan tashqari qattiq tuzilgan. Byudjet buzilmasligi uchun unga «bo'shliq» ham kerak.

Ishlaydigan byudjetning uch savol asosida tuziladi:
1. Bu men uchun zaruratmi? — ovqat, yashash joyi, kasbga kerakli transport va aloqa.
2. Bu istakmi? — ko'ngilochar, qo'shimcha xaridlar, yangi buyum.
3. Bu pulni kelajak uchunmi ajratyapman? — jamg'arma va qarz to'lovi.

Keng tarqalgan me'yor — 50/30/20: daromadning qariyb 50 foizi zaruratga, 30 foizi istaklarga, 20 foizi jamg'arma va qarzga. Bizning shartli namunada (9 000 000 so'm) bu 9 000 000 × 0,50 = 4 500 000; 9 000 000 × 0,30 = 2 700 000; 9 000 000 × 0,20 = 1 800 000 degani. Yig'indisi: 4 500 000 + 2 700 000 + 1 800 000 = 9 000 000. Lekin bu me'yor qonun emas: doimiy xarajati katta bo'lgan oilada zarurat 65 foizga chiqadi, istak qisqaradi. Muhimi — foizlar yig'indisi 100 foizdan oshmasligi.

Ikkinchi usul — nol balansli byudjet: har bir pul qismiga joy topasiz, «bekor qolgan» pul bo'lmaydi. Daromad kelishi bilan reja bo'yicha bo'linadi. Uchinchi usul — konvert usuli: zarurat to'lovlaridan keyin qolgan naqd pulni ikkita konvertga bo'lasiz — biri oziq-ovqat va kunlik xarajat, ikkinchisi erkin xarajat. Konvert tugasa, oy oxirigacha shu xarajat turi yopiladi. Bu usul karta bilan to'lovda «qancha qoldi» hissi yo'qoladigan odamlarga ishlaydi.

Keng tarqalgan xatolar: bir vaqtda barcha turumni kesish (ikki haftadan keyin charchash kafolatlangan); rejadagi raqamlarni oy davomida yangilamaslik; «orqada qolgan» pulni o'z-o'zidan jamg'arma deb hisoblash.

Amaliyot: o'z daromadingizni oling va uni zarurat / istak / jamg'arma ustunlariga bo'ling. Har ustunga bittadan aniq misol yozing. So'ng «istak» ustunidan 10 foizni jamg'armaga ko'chiring va yangi variantni ham yozib qo'ying.$txt$,
 540, false),
('096013ae-d02c-4e32-a327-ea57ae0df048','ca967619-b952-4519-8efd-178f0565f9cd',
 'Xarajatni turkumlash: pul qayerga ketmoqda?',
 'Yuzlab mayda to''lovdan umumiy manzarani ajratib olish.',
 2,'text',
 $txt$Xarajat ro'yxati uzun bo'lsa, undan hech narsa tushunarsiz bo'lib qoladi. Shuning uchun yozuvlar 4-6 ta turkumga birlashtiriladi: zarurat (ovqat, yashash, transport, aloqa), salomatlik, ta'lim, ko'ngilochar, shaxsiy xarajat, qarz to'lovi. Turkumlar soni kam bo'lsa — solishtirish oson bo'ladi.

Namuna ko'ramiz. Oy davomidagi jami xarajat 5 400 000 so'm deb olamiz (shartli raqamlar). Undan ovqatga 2 700 000, transportga 810 000, aloqa va kommunalkaga 540 000, ko'ngilochar va do'stlar bilan uchrashuvga 675 000, qolgan qismi boshqaga ketgan. Ulushlarni hisoblaymiz: ovqat 2 700 000 ÷ 5 400 000 = 0,50, ya'ni 50 foiz. Transport 810 000 ÷ 5 400 000 = 0,15, ya'ni 15 foiz. Aloqa va kommunalka 540 000 ÷ 5 400 000 = 0,10, ya'ni 10 foiz. Ko'ngilochar 675 000 ÷ 5 400 000 = 0,125, ya'ni 12,5 foiz. Qolgan qism 5 400 000 - 2 700 000 - 810 000 - 540 000 - 675 000 = 675 000, ya'ni yana 12,5 foiz. Jami ulushlar: 50 + 15 + 10 + 12,5 + 12,5 = 100 foiz — hisob to'g'ri.

Kunlik o'rtacha xarajat: 5 400 000 ÷ 30 = 180 000 so'm. Bu raqam foydali, chunki «bugun qancha sarfladim?» degan savolga tez javob beradi va ortirib yuborilgan xarajatni ko'rsatadi.

Mayda xarajatlar haqida muhim bir hisob: haftada 15 000 so'mlik takroriy xarid yiliga 15 000 × 52 = 780 000 so'm. Kuniga 5 000 so'm esa 365 × 5 000 = 1 825 000 so'm. Har biri alohida «arzon» ko'rinadi, yig'indisi esa oylik jamg'armaga teng bo'lishi mumkin.

Keng tarqalgan xatolar: har xil turkumni bir qutiga solish (masalan, do'stga berilgan qarz «ovqat»ga yoziladi); internet to'lovlarini umuman yozmaslik; bir oylik ma'lumot bilan «men shunday yashayman» degan xulosa chiqarish — mavsumiy xarajatlar (kiyim, ta'til, o'qishga tayyorgarlik) bitta oyga to'g'ri keladi.

Amaliyot: oxirgi oyning xarajatlarini 5 ta turkumga ajrating va har birining ulushini foizda yozing. Eng katta ulushli turkumdan bittasini tanlab, keyingi oyda unda qanday tejash mumkinligi haqida ikkita aniq usul yozing.$txt$,
 600, false),
('a54d5aaf-58b4-44aa-99b5-71ef90da176e','ca967619-b952-4519-8efd-178f0565f9cd',
 'Maqsadli jamg''arma: maqsad + muddat + summa',
 'Orzuni oylik to''lovga aylantiradigan uch qadamli hisob.',
 3,'text',
 $txt$«Jamg'arma qilish kerak» degan fikr amalga oshmaydi, chunki unda aniq maqsad yo'q. Ishlaydigan formula uch qismdan iborat: maqsad, muddat, har oy kerakli summa. Hisob oddiy: (maqsad - hozirgi pul) ÷ oy soni.

Namuna: 12 oydan keyin 18 000 000 so'mlik maqsad bor, hozircha jamg'arma yo'q deb olamiz. 18 000 000 ÷ 12 = 1 500 000 so'm — har oy shuncha ajratish kerak. Agar hozir 6 000 000 so'm jamg'arilgan bo'lsa: (18 000 000 - 6 000 000) ÷ 12 = 12 000 000 ÷ 12 = 1 000 000 so'm. Maqsad uzoqroq bo'lsa, yuk yengillashadi: 18 000 000 ÷ 18 oy = 1 000 000 so'm. Shu tarzda muddat bilan oylik summa bir-biriga bog'liq ko'rinadi — bu sizning asosiy vositangiz.

Ikkinchi muhim jamg'arma — zaxira fondi. Uning maqsadi boyish emas, kutilmagan holatda ishingizni yoki rejalaringizni buzmaslik. Umumiy me'yor: o'zingizning zarurat xarajatingizning 3-6 barobari. Namuna: oylik zarurat xarajat 7 200 000 bo'lsa, uch oylik fond 7 200 000 × 3 = 21 600 000, olti oylik fond esa 7 200 000 × 6 = 43 200 000 so'm. Bu summa bir kunda yig'ilmaydi — uni ham oyga bo'lamiz: 21 600 000 ÷ 24 oy = oyiga 900 000 so'm.

Keng tarqalgan xatolar:
1) «Oy oxirida qolganini jamg'arma qilaman». Amalda hech narsa qolmaydi. To'g'ri tartib teskari: daromad kelishi bilan avval jamg'arma, keyin xarajat.
2) Bitta jamg'armaga barcha maqsadni aralashtirish. Natijada zaxira fondidan «vaqtinchalik» olib, uni qaytarmaysiz.
3) Maqsadni sanasiz qo'yish: «biror kuni» — bu muddat emas.
4) Faqat pulni hisoblab, vaqt va kuch xarajatini unutm — ba'zi maqsadga pul emas, mashg'ulot kerak.

Amaliyot: uch maqsad yozing — bittasi 6 oylik, bittasi 2 yillik, bittasi zaxira fondi. Har biriga summa va aniq sana belgilang, so'ng oylik summasini yuqoridagi formula bilan hisoblang. Agar yig'indisi daromadingizdan oshsa, muddatni uzaytiring yoki summani kamaytiring.$txt$,
 600, false),
('8f98fc38-5156-4795-9afd-2751c65c2955','15f7adaf-913c-44c5-b4de-ee7cc2c9ab9f',
 'Foiz nima: sodda foiz va asosni bilish',
 'Foiz har doim biror asosga nisbatan hisoblanadi — shu yerda xato ko''p.',
 0,'text',
 $txt$Foiz — pulning vaqt narxi. Biror summani biror muddatga berish yoki olish uchun to'lanadigan qo'shimcha to'lov. Sodda foizda hisob faqat boshlang'ich summaga (asosga) quriladi: foiz summasi = asos × stavka × muddat.

Namuna hisoblar (stavkalar shartli, faqat mashq uchun): asos 10 000 000 so'm, yillik stavka 12 foiz, muddat 1 yil. Foiz summasi = 10 000 000 × 0,12 × 1 = 1 200 000. Yakuniy jami = 10 000 000 + 1 200 000 = 11 200 000 so'm. Muddat yarmiga qisqartsa: 10 000 000 × 0,12 × 0,5 = 600 000. Bu yerda muhim nuqta — «yillik 12 foiz» degani yarim yilga 6 foiz degani, 12 emas.

Ikkinchi namuna asos masalasini ko'rsatadi. Birinchi yil oxirida 11 200 000 bo'ldi. Endi yana 12 foiz hisoblasak, asos endi 11 200 000: 11 200 000 × 0,12 = 1 344 000. E'tibor bering, stavka o'zgarmadi, lekin foiz summasi 1 200 000 dan 1 344 000 ga oshdi, chunki asos oshdi. Foiz haqida gapirganda «nega nisbatan?» degan savolni berish — eng foydali odat.

Nisbiy va absolyut farqni ham ajratish kerak. Stavka 12 foizdan 15 foizga chiqsa, farq 3 foiz bandi (absolyut), lekin bu stavkaning o'zi 3 ÷ 12 = 0,25, ya'ni 25 foizga oshgani demak. Shartli 12 000 000 so'mlik to'lovda bu farq: 12 000 000 × 0,03 = 360 000 so'm qo'shimcha yillik to'lov.

Keng tarqalgan xatolar: yillik va oylik stavkani chalkashtirish; oylik to'lovni «yillik stavkani 12 ga bo'lish» deb noto'g'ri hisoblash (ba'zi to'lov turlarida asos kamayib boradi, shuning uchun sodda bo'lish yetarli emas); chegirma va ustama foizini asossiz solishtirish; foiz daromadmi yoki xarajatmi — ekanini unutm.

Amaliyot: o'zingiz uchun shartli 5 000 000 so'mga 3 yillik, yillik 10 foiz stavka bilan sodda foizni hisoblang va yakuniy jamlanmani yozing. So'ng «agar stavka 12 foizga chiqsa, qo'shimcha qancha?» degan savolga javob toping.$txt$,
 600, false),
('8144bc99-1df4-48ff-864a-5446ab3d9643','15f7adaf-913c-44c5-b4de-ee7cc2c9ab9f',
 'Murakkab foiz: vaqt qanday kuchga aylanadi',
 'Foiz ustidan foiz — vaqt o''tishi bilan egiluvchi o''sish.',
 1,'text',
 $txt$Murakkab foizda har davr yakunidagi foiz keyingi davr uchun asosga qo'shiladi. Ya'ni siz foizga ham foiz olasiz (yoki to'laysiz). Formula: yakuniy summa = asos × (1 + stavka) ning davr soni darajasi — ya'ni (1 + stavka) ni davr soni marta o'zi bilan ko'paytiramiz.

Yechilgan misol (stavkalar shartli). Asos 10 000 000 so'm, yillik stavka 10 foiz. Yillar bo'yicha hisoblaymiz:
1-yil: 10 000 000 × 1,10 = 11 000 000.
2-yil: 11 000 000 × 1,10 = 12 100 000.
3-yil: 12 100 000 × 1,10 = 13 310 000.
4-yil: 13 310 000 × 1,10 = 14 641 000.
5-yil: 14 641 000 × 1,10 = 16 105 100.

Xulosa chiqarish uchun sodda foiz bilan solishtiramiz: 10 000 000 × 0,10 × 5 yil = 5 000 000 foiz, jami 15 000 000. Murakkab foizda esa 16 105 100. Farq 16 105 100 - 15 000 000 = 1 105 100 so'm — besh yil ichida paydo bo'lgan «vaqt bonusi». Davr uzayganda bu farq keskin oshadi.

Ikkinchi muhim narsa — qoida. Ma'lum summa ikki barobarga oshishi uchun kerak bo'lgan yillar sonini taxminiy hisoblashda 72 ni foiz soniga bo'lish yetarli: 10 foizda 72 ÷ 10 = 7,2 yil. Aniq hisobda bu 7,3 yilga yaqin — demak, qoida amaliy maqsadlar uchun kifoya. Xuddi shu qoida qarz uchun ham ishlaydi: foiz qancha yuqori bo'lsa, qarzingiz shuncha tez ikki barobar o'sadi.

Murakkab foizning ikki tomonlama ekanligi — asosiy g'oya: jamg'armada u sizning yordamchingiz, uzoq muddatli va yuqori foizli qarzda esa sizga qarshi ishlaydi. Shuning uchun «stavka qancha?» savolidan ko'ra «qancha davr va qanday muddatga?» savoli ko'proq narsa hal qiladi.

Keng tarqalgan xatolar: foiz davriyligini tekshirmaslik (yillik 12 foiz har oy hisoblansa, oyiga 1 foiz, yiliga esa 12 foiz emas, biroz ko'proq chiqadi); «5 yilda 10 foiz = 50 foiz» deb hisoblash; o'sishni boshlang'ich summa emas, joriy summa ulushida ko'rish.

Amaliyot: 20 000 000 so'mga shartli 8 foiz bilan 3 yillik murakkab o'sishni qadam-baqadam hisoblang va sodda foiz natijasi bilan solishtiring. Farqni yozing.$txt$,
 600, false),
('0937f6c7-8e5f-4654-b931-5f817651ab92','15f7adaf-913c-44c5-b4de-ee7cc2c9ab9f',
 'Inflyatsiya: pulning sekin yo''qolishi',
 'Nominal va real qiymat farqi, xarid qobiliyatini hisoblash.',
 2,'text',
 $txt$Inflyatsiya — narxlar umumiy darajasining vaqt o'tishi bilan oshishi. Natijada bir xil pul miqdori kamroq narsa olish imkonini beradi. Bu hodisa pulning xarid qobiliyatiga ta'sir qiladi: miqdor bilan pul o'zgarmaydi, lekin uning «kuchi» kamayadi. Aniq raqamlar va davriy ko'rsatkichlar bu kursda berilmaydi — siz o'zingizning mamlakatingizdagi ochiq rasmiy ma'lumotlarni ishlatib, quyidagi hisoblarni qayta bajaring.

Hisob mantig'ini shartli 9 foizlik yillik inflyatsiya namunasida ko'ramiz. Bugun 1 000 000 so'mga oladigan savat bir yildan keyin qimmatlaydi: narxlar 1,09 marta oshgan, demak o'sha savat 1 090 000 so'm turadi. Teskari tomondan, bugungi 1 000 000 so'mning bir yildan keyingi xarid kuchi 1 000 000 ÷ 1,09 = 917 431 so'm atrofiga tushadi. Teskari tomondan: bugun 100 000 so'm turadigan narsa bir yildan keyin 100 000 × 1,09 = 109 000, ikki yildan keyin 100 000 × 1,09 × 1,09 = 118 810, uch yildan keyin 100 000 × 1,09³ = 129 503 so'm atrofida turadi deb taxmin qilish mumkin.

Ikkinchi muhim juftlik — nominal va real qiymat. Nominal — raqamdagi o'zgarish; real — inflyatsiyadan tozalangan o'zgarish. Taxminiy usul: real o'sish ≈ nominal stavka - inflyatsiya. Aniqroq usul: (1 + nominal) ÷ (1 + inflyatsiya) - 1. Shartli misolda nominal 12 foiz, inflyatsiya 9 bo'lsa: 1,12 ÷ 1,09 = 1,0275, ya'ni real o'sish taxminan 2,75 foiz. Ko'rinib turibdiki, «12 foiz» degan raqam hayotda 2,75 foizlik foyda bo'lishi mumkin. Agar stavka inflyatsiyadan past bo'lsa, nominal summa o'sadi, lekin real xarid qobiliyati kamayadi.

Keng tarqalgan xatolar: inflyatsiyani faqat «narxlar oshdi» deb hisoblab, jamg'arma maqsadiga kiritmaslik; yilning boshida qo'yilgan summani oxirida «oshdi» deb xulosa qilish; turli tovarlar bir xil tezlikda qimmatlashadi deb o'ylash — har xil xarajatingiz turlicha o'zgaradi.

Amaliyot: o'zingiz tanlagan shartli inflyatsiya stavkasi bilan 3 yildan keyin 10 000 000 so'mlik jamg'armaning xarid qobiliyati qancha bo'lishini hisoblang va nominal summa bilan solishtiring.$txt$,
 600, false),
('9b130859-695d-424f-8555-7dabb30bb0b6','15f7adaf-913c-44c5-b4de-ee7cc2c9ab9f',
 'Maqsadni vaqt va foiz bilan qayta hisoblash',
 'Uch o''zgaruvchini bitta jadvalga yig''ish: summa, muddat, real qiymat.',
 3,'text',
 $txt$Oldingi darslarda jamg'arma uchun kerakli oylik summani maqsadni muddatga bo'lish orqali topdik. Endi unga ikkita real omil qo'shamiz: pulning o'zi ham vaqt bilan o'sishi, xarajat ham vaqt bilan o'sishi. Buni bitta ketma-ketlikda yechishni o'rganamiz.

Yechilgan misol (raqamlar shartli): bir yildan keyin kerak bo'lgan maqsad bugun 20 000 000 so'm turadi. Hozir 10 000 000 so'm jamg'arma bor. Shartli yillik o'sish 5 foiz, shartli narxlar oshishi 9 foiz.

1-qadam: bor pul bir yildan keyin qancha bo'ladi? 10 000 000 × 1,05 = 10 500 000 so'm.
2-qadam: maqsadning bir yildan keyingi taxminiy narxi qancha? 20 000 000 × 1,09 = 21 800 000 so'm.
3-qadam: yetishmaydigan qismni topamiz: 21 800 000 - 10 500 000 = 11 300 000 so'm.
4-qadam: oylik summa: 11 300 000 ÷ 12 = 941 667, ya'ni taxminan 942 000 so'm.

Endi xato variantni ko'ramiz. Agar inflyatsiyani umuman hisobga olmasangiz: 20 000 000 - 10 500 000 = 9 500 000, deb olamiz 9 500 000 ÷ 12 = 791 667, ya'ni 792 000 so'm. Farq: 942 000 - 792 000 = 150 000 so'm. Boshqacha qilib aytganda, inflyatsiyani hisobga olmagan reja kerakli summaning qariyb 16 foizini qoldirib ketgan (792 000 ÷ 942 000 = 0,84, ya'ni 84 foizi). Bitta hisoblash xatosi butun rejaning oxirida «yetmadi» degan holatga olib keladi.

Shu tartib istalgan maqsadga tatbiq etiladi: sana belgilash → maqsad narxini shu sanaga moslashtirish → bor pulning o'sishini hisoblash → farqni oyga bo'lish → hosil bo'lgan oylik summani daromadga moslashtirish. Oxirgi qadam ko'pincha «reja ishlamaydi» degan yechimga olib keladi — bu yomon emas, maqsadni keyinga surish yoki summasini qisqartirish mumkin.

Keng tarqalgan xatolar: maqsad narxini bugun bilan cheklash; jamg'armaning o'sishini hisobga olmaslik; oylik summani butun daromadga nisbatan emas, qolgan pulga nisbatan hisoblash; hisobni bir marta qilib, keyin qayta ko'rganlik qilmaslik.

Amaliyot: o'zingizning bitta haqiqiy maqsadingizga shu to'rt qadamni qo'llang va uch xil holatda hisoblang: inflyatsiyasiz, inflyatsiyasiz va o'sishsiz, hammasi bilan. Uch oylik summani yozing va qaysi biri daromadingizga mos kelishini belgilang.$txt$,
 600, false),
('f9c8fa6b-20ac-4f31-89af-d9d3e2a53661','acbc1290-f380-4e7d-bc73-3e626434ee8c',
 'Kreditning to''liq narxi qanday hisoblanadi?',
 'Oylik to''lov emas — nechta to''lovsiz qancha qaytaramiz.',
 0,'text',
 $txt$Kredit — bu kelajakdagi daromadingizni bugunga ko'chirish, bunday ko'chirish uchun esa qo'shimcha to'lov beriladi. Muhim savol «oyiga qancha to'layman?» emas, «jami qancha qaytaraman?». Bu darsda shu ikki savol farqini raqamlarda ko'ramiz. Barcha stavkalar shartli — real takliflarni solishtirmaymiz, faqat hisoblash mantig'ini o'rganamiz.

Namuna: olingan summa 12 000 000 so'm, yillik stavka shartli 12 foiz (oyiga 1 foiz), muddat 12 oy, to'lov har oy teng qismlar bilan. Hisob formulasi: oylik to'lov = summa × i × (1 + i)ⁿ ÷ ((1 + i)ⁿ - 1), bu yerda i = 0,01, n = 12. (1,01)¹² = 1,1268. Demak, oylik to'lov = 12 000 000 × 0,011268 ÷ 0,1268 ≈ 1 066 000 so'm. Jami qaytariladi: 1 066 000 × 12 ≈ 12 794 000, ortiqcha to'lov ≈ 794 000 so'm — asosning qariyb 6,6 foizi.

Xuddi shu summani 36 oyga olsak: (1,01)³⁶ = 1,4308, oylik to'lov = 12 000 000 × 0,014308 ÷ 0,4308 ≈ 399 000 so'm. Oylik to'lov deyarli ikki marta kamaydi, lekin jami qaytariladi: 399 000 × 36 ≈ 14 358 000, ortiqcha to'lov ≈ 2 358 000 so'm — asosning 19,6 foizi. Asosiy xulosa shu: muddat uzayganda oylik yuk yengillashadi, umumiy narx esa oshadi.

Nega 12 foizlik stavkada ortiqcha to'lov 12 foizdan kam? Chunki asos har oy kamayib boradi va foiz qolgan qismga hisoblanadi. Boshqa tomondan, agar foiz butun muddat davomida asl summasiga hisoblansa, ortiqcha to'lov 12 000 000 × 0,12 = 1 440 000 bo'lardi. Shuning uchun «yillik stavka» va «jami narx» ikki xil narsa.

To'liq narx faqat foiz emas: rasmiylashtirish to'lovlari, majburiy xarajatlar, sug'urta, muddatdan oldin qaytarish shartlari — bularning hammasi umumiy summaga qo'shiladi. Shartnomani o'qiyotganda mana bu savollarni yozing: jami qancha qaytaraman, muddatdan oldin qaytarsam chegirma yoki jarima bormi, to'lov kechiksa qanday hisoblanadi.

Keng tarqalgan xatolar: faqat oylik to'lovga qarab «ko'tararli-ko'tarmasligim»ni hal qilish (umumiy narx hisoblanmaydi); yillik foizni butun muddatning narxi deb o'ylash; «foizsiz» aksiyalarda qo'shimcha xarajatlar (sug'urta, rasmiylashtirish, narx farqi) yashirilishi mumkinligini tekshirmaslik; minimal to'lovni tanlab, muddatni uzaytirib yuborish.

Amaliyot: shartli 6 000 000 so'mlik, yillik 10 foiz stavkada 12 va 24 oylik to'lovlarni yuqoridagi formula bilan hisoblang, umumiy narxini solishtiring va farqni yozing.$txt$,
 600, false),
('b859281f-03f4-4283-879e-7850f77e49be','acbc1290-f380-4e7d-bc73-3e626434ee8c',
 'Xavf va sug''urta: ehtimollik mantig''i',
 'Kutilgan zararni hisoblash va qaysi xavfni ko''tarish mumkinligini tanlash.',
 1,'text',
 $txt$Har bir rejalashtirilmagan hodisa ikki son bilan tavsiflanadi: qanchalik tez-tez sodir bo'ladi (ehtimollik) va qancha zarar beradi (miqyos). Bu ikkita sonning ko'paytmasi — kutilgan zarar. Sug'urta mantig'i shu yerda boshlanadi: katta, lekin kam uchraydigan zararni sug'urtaga, kichik va tez-uchraydigan zararni esa o'z zaxira fondiga yuklash maqsadga muvofiq.

Namuna (raqamlar shartli): 4 000 000 so'mlik jihoz bor, uni shikastlash holati yiliga taxminan 100 marta urinishdan 2 tasi sodir bo'ladi, ya'ni 2 foiz ehtimollik. Zarar bo'lsa, taxminan 1 000 000 so'm. Kutilgan zarar = 0,02 × 1 000 000 = 20 000 so'm. Endi ikkita holatni solishtiramiz: agar yillik to'lov 25 000 so'm bo'lsa, siz kutilgan zarardan biroz ko'proq to'laysiz — evaziga 1 000 000 so'mlik zarbani ko'tarmaysiz. Agar to'lov 150 000 so'm bo'lsa, kutilgan zarar to'lovning 13 foiziga teng (20 000 ÷ 150 000 ≈ 0,13) — bunday shartda zaxira fondi bilan o'z xavfingizni o'zingiz qoplash oqilroq bo'lishi mumkin. Bu yerda yagona to'g'ri javob yo'q, muhimi — raqamlarni bilib tanlash.

Zaxira fondi — sug'urtaning o'rnini bosadigan eng birinchi vosita. 4 000 000 so'mlik zarar sizni kasbingizdan yoki o'qishingizdan ayirsa — uni zaxira bilan qoplab bo'lmaydi, demak, bunday xavfni uzatish (sug'urta) yoki kamaytirish (ehtiyot choralari) kerak. Agar zarar 200 000 bo'lsa va sizda 1 000 000 zaxira bor — xavf ko'tariladigan darajada.

Xavfni kamaytirishning uch umumiy yo'li: cheklash (ehtimollikni pasaytirish — masalan, zaxira nusxa saqlash), uzatish (sug'urta yoki boshqa shartnomalar orqali), qabul qilish (kutilgan zararni rejalashtirish). Bundan tashqari, daromad manbalarini xilma-xil qilish — hamma «bitta joydan» kelib chiqqan bo'lsa, bitta hodisa butun daromadni kesadi.

Keng tarqalgan xatolar: arzon narsaga qimmatroq sug'urta sotib olish; shartnomadagi istisnolar va «sug'urta hodisasi» ta'rifini o'qimaslik; faqat «mendagi sodir bo'lmaydi» deb hisoblash; shag'iy to'lov (o'zingiz qoplaydigan qism) tushunchasini bilmaslik.

Amaliyot: o'zingizning uchta xavingizni yozing va har biri uchun ehtimollik hamda zarar miqyosini shartli raqamlar bilan baholang. Kutilgan zararni hisoblang va har birini «zaxira bilan qoplanadi» yoki «uzatilishi kerak» deb belgilang.$txt$,
 600, false),
('c92ab8a4-3f2e-403a-844d-5fb8f624abe0','acbc1290-f380-4e7d-bc73-3e626434ee8c',
 'Bitta sahifadagi shaxsiy moliyaviy reja',
 'Barcha bilimlarni bitta hujjatga yig''amiz va uni yangilab borish tartibini qo''yamiz.',
 2,'text',
 $txt$Kursni yakunlashda bitta aniq natija bo'ladi: bitta sahifadagi shaxsiy moliyaviy reja. Uzoq va murakkab reja ishlatilmaydi — qisqa, ko'rinadigan va yangilanadigan reja ishlaydi. Uning beshta bo'limi bor.

1. Holat: sof boylik. Sof boylik = aktivlar - majburiyatlar. Namuna: jamg'arma va boshqa aktivlar 8 500 000, qoldiq qarzlari 3 000 000 bo'lsa, sof boylik = 8 500 000 - 3 000 000 = 5 500 000 so'm. Bu raqamni yildan yilga bir xil tartibda qayta hisoblasangiz, o'sishni ko'rasiz.
2. Oqim: daromad, xarajat, balans. Birinchi darsdagi jadval — shu bo'lim.
3. Maqsadlar: uch muddat — yaqin (6 oy), o'rta (1-3 yil), uzoq. Har biriga summa, sana va oylik hissa yoziladi (to'rtinchi darsdagi formula).
4. Xavf qalqoni: zaxira fond miqdori va undan foydalanish sharti. Qoida aniq bo'lsin: «ish yo'qolishi yoki kasallik» — ha, «yangi telefon» — yo'q.
5. Ko'rib chiqish tartibi: har chorakda bir marta, 20 daqiqa. Rejadagi raqamlar yangilanadi, maqsadlar esa tekshiriladi — hayot o'zgarsa, maqsad ham o'zgarishi normal holat.

Endi shartli namunaviy rejamizni to'liq o'qib chiqamiz: daromad 9 000 000, zarurat 4 950 000, istaklar 2 250 000, jamg'arma 1 800 000. Jamg'armaning 1 200 000 so'mlik qismi zaxira fondiga (18 oyda 1 200 000 × 18 = 21 600 000), 600 000 so'mlik qismi esa o'rta muddatli maqsadga yo'naltiriladi. Qarz bor bo'lsa, undan ortiqcha to'lov yoki muddatni qisqartirish rejadagi alohida band bo'ladi — chunki kreditning to'liq narxi foizda emas, umumiy qaytariladigan sumada ko'rinadi.

Keng tarqalgan xatolar: rejaga birorta sana qo'ymaslik; raqamlarni yiliga bir marta yangilash; daromad o'sganda jamg'arma ulushini o'zgartirmaslik (o'sish xarajatga singib ketadi); inflyatsiyani maqsad hisobiga kiritmaslik; va eng asosiysi — bu kursni «boyish yo'li» deb tushunish. Bu kurs faqat savodxonlik uchun: hech qanday daromad va'dasi, mahsulot yoki investitsiya tavsiyasi berilmaydi.

Amaliyot: yuqoridagi beshta bo'limni bitta varaqda yozing. Har bo'limga bittadan aniq raqam va bittadan yangilash sanasi qo'ying. Varaqni ko'rinadigan joyga saqlang va birinchi tekshiruvni 30 kundan keyin qiling.$txt$,
 600, false);

-- ===== Kurs 2: Fizika: qonunlar va masala yechish strategiyasi =====
INSERT INTO lessons (id, module_id, title, description, order_index, content_type, text_content, video_duration, is_preview) VALUES
('d2ff257c-19d8-4bd8-9930-73c01ae4c64c','25fc239f-3419-4568-9222-dfd768928479',
 'Masala yechishning to''rt qadami',
 'Berilgan → formula → birlik → javob: kurs bo''yi ishlaydigan yagona tartib.',
 0,'text',
 $txt$Fizikada faqat qonunlarni bilish yetarli emas — ularni qo'llash tartibini bilish kerak. Bu kursning barcha darslarida bitta algoritmdan foydalanamiz va uni avtomatik odatga aylantiramiz.

1-qadam: berilgan va noma'lumni alohida yozish. Masala matnini o'qib, har bir sonni «nimani bildiradi?» deb belgilaysiz: s = 120 m, t = 15 s, v = ? Bu qadam qisqa, lekin eng ko'p xato shu yerda bo'ladi — berilgan son noto'g'ri o'qilsa, keyingi barcha hisob bekor bo'ladi.

2-qadam: formulani tanlash. Qaysi kattaliklar berilgan va qaysi biri so'ralayapti? Shu ikkisini bog'laydigan bitta munosabat izlanadi. Bir masalaga bir necha formula yaroqli bo'lishi mumkin — birinchisini tanlab, ikkinchisi bilan natijani tekshirish eng yaxshi usul.

3-qadam: SI birliklariga keltirish. Asosiy birliklar: metr (m), kilogramm (kg), sekund (s), nyuton (N), joul (J), vatt (Vt), volt (V), amper (A). Santimetrni metrga o'tkazishda 100 ga bo'lasiz, daqiqani sekundga o'tkazishda 60 ga ko'paytiramiz, km/soatni m/s ga o'tkazishda esa 3,6 ga bo'lasiz: 72 km/soat = 72 ÷ 3,6 = 20 m/s.

4-qadam: hisoblash va javobni tekshirish. Yakuniy ifodani sonlarni qo'yishdan oldin yozib olish qulay — kalkulyator xatosi shunda darrov ko'rinadi.

Yechilgan misol: avtomobil 120 m yo'lni 15 s da tekis o'tdi. Tezlik qancha?
Berilgan: s = 120 m, t = 15 s. Noma'lum: v. Formula: v = s ÷ t. Birliklar tayyor. Hisob: v = 120 ÷ 15 = 8 m/s. Tekshirish: 8 × 3,6 = 28,8 km/soat — shahar ichi uchun mantiqiy tezlik.

Birlik xatosi qanday ko'rinishini ham ko'ramiz: vaqtni 15 daqiqa deb olsak, SI da t = 15 × 60 = 900 s, v = 120 ÷ 900 ≈ 0,13 m/s — piyodan ham sekin. Javobning o'zi «nimadir noto'g'ri» deb aytmoqda.

Keng tarqalgan xatolar: birlikni umuman yozmaslik; formulani algebra bilan aralashtirib, sonni noto'g'ri joyga qo'yish; «har qanday sonni bir-biriga ko'paytirsak bo'ladi» degan taxmin; tekshirish qadamini vaqt yetishmasligi bilan o'tkazib yuborish.

Amaliyot: quyidagi masalani to'rt qadam bilan, har qadamni alohida yozib yeching: 300 m masofani velosipedchi 25 s da o'tdi. Tezlikni m/s da va km/soat da toping. Hisobingizni tekshirish uchun javobingizni 3,6 ga ko'paytiring — 43,2 km/soat chiqishi kerak.$txt$,
 540, true),
('72bec917-74e7-4d8c-80b7-fd0037536ae6','25fc239f-3419-4568-9222-dfd768928479',
 'Kinematika: tezlik, tezlanish va yo''l',
 'Uch asosiy formula va ularni bir-biri bilan tekshirish.',
 1,'text',
 $txt$Kinematika harakatni «nima sababdan» deb so'ramasdan tavsiflaydi: qancha yo'l, qancha vaqt, qanday tezlik. Uch tushuncha yetadi: yo'l (s, m), tezlik (v, m/s) va tezlanish (a, m/s²).

Tekis harakatda: v = s ÷ t.
Tekis o'zgaruvchan harakatda tezlanish: a = (v - v0) ÷ t, bu yerda v0 — boshlang'ich tezlik.
Yo'l: s = v0 · t + (a · t²) ÷ 2.
Vaqt ishtirok etmagan holatda: v² - v0² = 2 · a · s.

Yechilgan misol 1. Avtomobil tinch holatdan harakatlanib, 5 s dan keyin 20 m/s tezlikka chiqdi. Tezlanish va bosib o'tgan yo'lni topamiz.
Berilgan: v0 = 0, v = 20 m/s, t = 5 s.
Tezlanish: a = (20 - 0) ÷ 5 = 4 m/s².
Yo'l: s = 0 · 5 + (4 · 5²) ÷ 2 = (4 · 25) ÷ 2 = 50 m.
Tekshirish uchun uchinchi formulani ishlatamiz: v² = 2 · a · s → 20² = 400, va 2 · 4 · 50 = 400. Ikkala tomon teng — javob to'g'ri. Yana bir tekshirish: tezlanish doim bo'lganda o'rtacha tezlik (v0 + v) ÷ 2 = (0 + 20) ÷ 2 = 10 m/s, demak s = 10 · 5 = 50 m ✓.

Yechilgan misol 2. To'xtash. 15 m/s tezlik bilan ketayotgan avtomobil -3 m/s² tezlanish bilan sekinlashdi. Qancha vaqtda to'xtaydi va qancha yo'l o'tadi?
Vaqt: 0 = 15 + (-3) · t → t = 15 ÷ 3 = 5 s.
Yo'l: s = 15 · 5 - (3 · 25) ÷ 2 = 75 - 37,5 = 37,5 m.
Yoki v² - v0² = 2 · a · s dan: 0 - 225 = 2 · (-3) · s → s = 225 ÷ 6 = 37,5 m ✓.

Keng tarqalgan xatolar: sekinlashishda tezlanishning ishorasini unutish (-3 emas, 3 qo'yilsa, to'xtash yo'li emas, ortish yo'li chiqadi); km/soatni m/s ga aylantirmasdan formulaga qo'yish; o'rtacha tezlikni «tezliklar yig'indisi ÷ 2» deb har qanday harakatda qo'llash (bu faqat tezlanish doim bo'lganda ishlaydi); «yo'l» va «ko'chish» ni bir xil deb o'ylash.

Amaliyot: v0 = 5 m/s bilan harakatlanayotgan jism 4 m/s² tezlanish bilan 6 s yurdi. Oxirgi tezlik va bosib o'tgan yo'lni toping, so'ng javobingizni v² - v0² = 2 · a · s formulasi bilan tekshiring.$txt$,
 600, false),
('db2408d8-1e0f-41a4-b534-6f80e4d283be','25fc239f-3419-4568-9222-dfd768928479',
 'Erkin tushish: og''irlik kuchining tezlanishi',
 'Massaga bog''liq bo''lmagan harakat va uni hisoblash.',
 2,'text',
 $txt$Erkin tushish — faqat og'irlik kuchi ta'siridagi harakat. Bunday harakatda tezlanish barqaror va u jism massasiga bog'liq emas: g = 9,8 m/s². Taxminiy hisoblarda g = 10 m/s² olinadi — bu tezkor baholash uchun qulay, lekin rasmiy yechimda 9,8 ishlatiladi.

Formulalar (tinch holatdan tushayotgan jism uchun):
v = g · t
h = (g · t²) ÷ 2
v² = 2 · g · h

Yechilgan misol 1. Tosh tinch holatdan tushirildi. 2 s dan keyin tezligi qancha va qancha masofani bosib o'tgan?
v = 9,8 · 2 = 19,6 m/s.
h = (9,8 · 2²) ÷ 2 = (9,8 · 4) ÷ 2 = 19,6 m.
Ikkala son ham 19,6 chiqishi tasodif — birliklar har xil: biri m/s, biri m.

Yechilgan misol 2. 45 m balandlikdan tushayotgan jismning yerga yetish vaqtini topamiz.
h = (g · t²) ÷ 2 dan: t = √(2h ÷ g) = √(2 · 45 ÷ 9,8) = √(90 ÷ 9,8) = √9,18 ≈ 3,03 s.
Tezlik: v = 9,8 · 3,03 ≈ 29,7 m/s.
Tekshirish: v² = 2 · g · h = 2 · 9,8 · 45 = 882, √882 ≈ 29,7 m/s ✓.
Boshqa tekshirish: o'rtacha tezlik (0 + 29,7) ÷ 2 = 14,85 m/s, 14,85 · 3,03 ≈ 45 m ✓.
Agar g = 10 deb olsak: t = √(90 ÷ 10) = √9 = 3 s, v = 30 m/s — farq kichik, bu tez baholash usuli.

Nega massa ahamiyatli emas? Og'irlik kuchi massaga proporsional (F = m · g), inertsiya ham massaga proporsional, shuning uchun m qisqaradi va a = F ÷ m = g bo'ladi. Vaziyat havo qarshiligi bo'lganda boshqacha: qog'oz varag'i sekin tushadi, chunki unga ta'sir qiluvchi havo kuchi katta; o'sha qog'ozni burab qo'ysangiz — tezroq tushadi, massa o'zgarmadi, shakl o'zgardi.

Keng tarqalgan xatolar: «tushirildi» bilan «otildi» ni aralashtirish (otilganda v0 = 0 emas); balandlikni sm da berib, uni m ga keltirmaslik; g ning birligini m/s emas, m/s² deb yozmaslik; vaqtni topishda ildizdan chiqishni unutish.

Amaliyot: 80 m quduqqa tosh tashlandi. g = 9,8 deb olib, toshning suvga yetish vaqtini va suvga urilish tezligini hisoblang. Javobingizni v² = 2 · g · h bilan tekshiring (taxminan 40 m/s chiqishi kerak).$txt$,
 600, false),
('f72b1a9c-b04d-4eaf-b0b8-ce71ae5a27d2','25fc239f-3419-4568-9222-dfd768928479',
 'Nyuton qonunlari: F = m · a',
 'Kuchlar yig''indisi, inersiya va ta''sir-akserta''sir.',
 3,'text',
 $txt$Kinematika harakatni tavsiflaydi, dinamika esa uni izohlaydi: harakatning o'zgarishi kuchga bog'liq. Nyutonning uch qonuni shu bog'lanishni to'liq beradi.

Birinchi qonun (inersiya): tashqi kuch ta'sir qilmaganda (aniqrog'i, kuchlar yig'indisi nol bo'lsa) jism tinch turadi yoki to'g'ri chiziq bo'ylab tekis harakatlanadi. Shuning uchun avtomobil keskin to'xtaganda tanangiz oldinga intiladi — uni hech kim itarmadi, u avvalgi harakatini davom ettirmoqchi.

Ikkinchi qonun: F_net = m · a. Bu yerda F_net — barcha kuchlarning vektor yig'indisi, a esa shu yig'indiga mos tezlanish.
Uchinchi qonun: har bir ta'sirga teng va qarama-qarshi yo'nalgan akserta'sir bor. Muhim jihat — bu ikki kuch har xil jismga ta'sir qiladi, shuning uchun ular bir-birini «o'chirmaydi».

Yechilgan misol 1. 2 kg massali jismga 6 N natijaviy kuch ta'sir qildi. Tezlanish: a = F ÷ m = 6 ÷ 2 = 3 m/s² ✓. Xuddi shu 6 N kuch 10 kg jismga ta'sir qilsa: a = 6 ÷ 10 = 0,6 m/s² — massa ortganda tezlanish kamayadi.

Yechilgan misol 2. Ishqalanish bilan masala. 10 kg massali qutini gorizontal taxtaga 30 N kuch bilan tortamiz, ishqalanish koeffitsienti μ = 0,2.
Tayanch reaksiyasi: N = m · g = 10 · 9,8 = 98 N.
Ishqalanish kuchi: F_is = μ · N = 0,2 · 98 = 19,6 N.
Natijaviy kuch: F_net = 30 - 19,6 = 10,4 N.
Tezlanish: a = 10,4 ÷ 10 = 1,04 m/s².
Agar tortish kuchi 19,6 N ga teng bo'lsa, F_net = 0 va jism tekis harakatlanadi (yoki tinch qoladi) — «kuch bo'lsa, harakat bo'ladi» degan fikr xato, kuch bo'lsa tezlanish bo'ladi.

Og'irlik va massa: og'irlik kuchi P = m · g. 5 kg uchun P = 5 · 9,8 = 49 N. Oy sirtida g ≈ 1,6 m/s² bo'lgani uchun og'irlik 5 · 1,6 = 8 N bo'lardi, massa esa 5 kg ligicha qolardi — massa bu modda miqdori, og'irlik esa kuch.

Keng tarqalgan xatolar: kuchlarni chizmasiz qo'shish (har doim erkin jism chizmasi tuzing); ta'sir va akserta'sirni bitta jismga yozib, «demak harakatlanib bo'lmaydi» degan noto'g'ri xulosaga kelish; N va kg ni bir xil narsa deb hisoblash; tortish kuchining vertikal tashqi kuch ta'sirida o'zgarishi mumkinligini hisobga olmaslik.

Amaliyot: 4 kg jismga bir yo'nalishda 20 N va unga qarshi 8 N kuch ta'sir qilsa, tezlanish qancha? So'ng jismning tezlanishini nolga tushirish uchun qancha qo'shimcha qarshi kuch kerakligini yozing.$txt$,
 600, false),
('95e6a5a4-7dd4-4700-94da-3ce2ac83a71a','694dea3e-8f33-4f78-bd71-72e62ca49674',
 'Ish va quvvat: kuch qancha ish bajaradi',
 'A = F · s, birligi J; quvvat esa ish tezligi.',
 0,'text',
 $txt$Fizikada «ish» so'zi kundalik ma'noda ishlatilmaydi. Ish bajarilganda kuch jismni ko'chiradi: A = F · s, agar kuch va ko'chish bir yo'nalishda bo'lsa. Ish birligi joul: 1 J = 1 N · 1 m. Kuch yo'l bilan burchak α hosil qilsa: A = F · s · cos α.

Yechilgan misol 1. Jismga 20 N kuch ta'sirida u 5 m siljidi. A = 20 · 5 = 100 J. Bu ish 4 s bajarilgan bo'lsa, quvvat P = A ÷ t = 100 ÷ 4 = 25 Vt. Quvvat — ish bajarilish tezligi, birligi vatt: 1 Vt = 1 J ÷ 1 s.

Yechilgan misol 2. Ko'tarish ishi. 10 kg massali yukni 2 m balandlikka ko'tardik.
Kuch og'irlikka teng (tekis ko'tarishda): F = m · g = 10 · 9,8 = 98 N.
A = 98 · 2 = 196 J. Bu ish 4 s da bajarilsa, P = 196 ÷ 4 = 49 Vt. Yukni sekinroq ko'tarsangiz, ish o'zgarmaydi (196 J), quvvat esa kamayadi — ikki turli kattalik.

Misol 3 (burchak bilan). Shu 20 N kuch 60° burchak ostida tortsa, A = 20 · 5 · cos 60 = 20 · 5 · 0,5 = 50 J. Burchak ortgani sari foydali ish kamayadi.

Eng ko'p chalkashadigan holat: qo'lda og'ir sumkani ko'tarib, gorizontal yo'lda yurish. Sizning ko'tarish kuchingiz vertikal, ko'chish esa gorizontal — 90°, cos 90 = 0, demak, bu kuchning bajariladigan ish fizika ma'nosida nol. Shuning uchun «yoradim» degan his — biologik mehnat, fizik ish emas.

Foydali ish hech qachon umumiy ishga teng bo'lmaydi: samara koeffitsienti η = A_foyda ÷ A_umum. Namuna: 240 J energiya sarflab, 180 J foydali ish bajarilsa, η = 180 ÷ 240 = 0,75, ya'ni 75 foiz. Qolgan 25 foiz issiqlik, tovush va ishqalanishga o'tadi — hech qanday mexanizm 100 foizli emas.

Keng tarqalgan xatolar: kuch va yo'lni to'g'ri birlashtirmaslik (kuch harakatga perpendikulyar bo'lsa, ish nol); quvvat va ishni almashtirib yuborish; «J» va «Vt» ni bir xil deb o'ylash; vaqtni unutm — quvvat vaqtsiz hisoblanmaydi; massani kg da olmaslik.

Amaliyot: 15 kg yukni 3 m balandlikka 6 s da ko'tardik. Bajarilgan ishni va quvvatni hisoblang (g = 9,8). Javobingizni tekshiring: ish 441 J, quvvat 73,5 Vt bo'lishi kerak.$txt$,
 600, false),
('5166f1d6-a050-4197-a217-965c309f7e31','694dea3e-8f33-4f78-bd71-72e62ca49674',
 'Energiya: kinetik, potensial va saqlanish qonuni',
 'Ikki energiya shakli va ularning bir-biriga o''tishi.',
 1,'text',
 $txt$Energiya — ish bajarish qobiliyati, birligi joul (J). Mexanikada ikki asosiy shakli bor: harakat energiyasi (kinetik) va joylashuv energiyasi (potensial).

Kinetik energiya: E_k = (m · v²) ÷ 2.
Potensial energiya (balandlikda): E_p = m · g · h.
To'liq mexanik energiya: E = E_k + E_p, va ishqalanish bo'lmasa u saqlanadi.

Yechilgan misol 1. 2 kg jism 3 m/s bilan harakatlanmoqda. E_k = (2 · 3²) ÷ 2 = (2 · 9) ÷ 2 = 9 J. Tezlik ikki barobar oshsa: E_k = (2 · 6²) ÷ 2 = (2 · 36) ÷ 2 = 36 J. E'tibor bering, tezlik 2 marta oshganda energiya 4 marta oshdi — chunki v kvadratga ko'tariladi. Shu bir xususiyat avtomobil xavfsizligining matematik asosi: tezlik ikki marta oshsa, to'xtash uchun kerakli ish (va taxminan to'xtash yo'li) to'rt marta oshadi.

Yechilgan misol 2. Energiya saqlanishi. 1 kg massali tosh 5 m balandlikdan tinch holatdan tushdi.
Yuqorida: E_p = 1 · 9,8 · 5 = 49 J, E_k = 0.
Pastda (havo qarshiligini hisobga olmaganda): butun 49 J kinetik energiyaga o'tgan: E_k = (m · v²) ÷ 2 dan v = √(2 · E_k ÷ m) = √(2 · 49 ÷ 1) = √98 ≈ 9,9 m/s.
Xuddi shu masalani massaga bog'liq bo'lmagan ko'rinishda yozsak: v = √(2 · g · h) = √(2 · 9,8 · 5) = 9,9 m/s — massa qisqarib ketdi, natija bir xil.

Yechilgan misol 3. 1200 kg avtomobil 15 m/s bilan yursa, E_k = (1200 · 225) ÷ 2 = 270 000 ÷ 2 = 135 000 J. Bu miqdor uni to'xtatish uchun bajarilishi kerak bo'lgan ishga teng.

Keng tarqalgan xatolar: v ni kvadratga ko'tarishni unutish (eng ko'p uchraydigan xato); «energiya yo'qoldi» deb yozish — u yo'qolmaydi, shakl almashtiradi (issiqlik, tovush, deformatsiya); E_p ni hisoblashda nol darajasini belgilamaslik (balandlik biror nuqtaga nisbatan olinadi); kinetik va potensial energiyani bir vaqtda «to'liq» deb hisoblab, yig'indini ikki marta olish.

Amaliyot: 3 kg jism 4 m/s bilan harakatlanmoqda va 7 m balandlikda turibdi. Uning E_k, E_p va to'liq energiyasini hisoblang (g = 9,8). So'ng jism yerga tushganda tezligini energiya saqlanish qonunidan toping.$txt$,
 600, false),
('69d351fa-2485-4b37-a110-92029c610079','694dea3e-8f33-4f78-bd71-72e62ca49674',
 'Impuls va uning saqlanishi',
 'm · v kattaligi, urilish masalalari va kuchning vaqt bo''yicha ta''siri.',
 2,'text',
 $txt$Impuls — harakat miqdori: p = m · v, birligi kg · m/s. Energiyadan farqli tomoni — impuls vektor, ya'ni yo'nalishga ega. Yopiq tizimda (tashqi kuchlar yig'indisi nol bo'lsa) impuls saqlanadi: urilishdan oldingi yig'indi keyingi yig'indiga teng.

Yechilgan misol 1. Xavfsizlik uchun qancha katta impuls? 1000 kg avtomobil 20 m/s da borsa: p = 1000 · 20 = 20 000 kg · m/s. Uni to'xtatish uchun shu impulsni «olib tashlash» kerak — qancha vaqtda, shuncha kichik kuch talab qilinadi.

Impuls va kuch bog'lanishi: F · t = Δp.
Yechilgan misol 2. 0,2 kg massali to'p 10 m/s tezlik bilan uchib, katta to'siqqa urilib to'xtadi. Impuls o'zgarishi: Δp = 0,2 · 10 = 2 kg · m/s. Agar to'qnashuv 0,05 s davom etsa, o'rtacha kuch F = 2 ÷ 0,05 = 40 N. Agar to'p yumshoq materialga tushib, to'xtash 0,2 s ga cho'zilsa: F = 2 ÷ 0,2 = 10 N. Impuls o'zgarishi bir xil, kuch esa 4 marta kichik — xavfsizlik yostiqchilari va shlyuzlar aynan shu tamoyil bilan ishlaydi: to'xtash vaqtini uzaytirib, kuchni kamaytirish.

Yechilgan misol 3. Saqlanish qonuni bilan urilish. 2 kg jism 4 m/s bilan harakatlanib, tinch turgan 6 kg jismga urilib, unga yopishib qoldi.
Impuls saqlanadi: 2 · 4 + 6 · 0 = (2 + 6) · v → 8 = 8v → v = 1 m/s.
Endi energiyani tekshiramiz: oldin E_k = (2 · 16) ÷ 2 = 16 J, keyin E_k = (8 · 1) ÷ 2 = 4 J. Demak, 16 - 4 = 12 J kinetik energiya boshqa shaklga o'tdi (issiqlik, deformatsiya, tovush). Impuls saqlandi, kinetik energiya saqlanmadi — bu to'liq elastik bo'lmagan urilishning belgisi.

Shu misol ikki qonunning farqini aniq ko'rsatadi: impuls tashqi kuch bo'lmasa saqlanadi; mexanik energiya esa ishqalanish va deformatsiya bo'lsa saqlanmaydi (to'liq energiya baribir saqlanadi).

Keng tarqalgan xatolar: yo'nalish ishorasini tashlab yuborish — qarama-qarshi yo'nalishda uchgan to'p uchun Δp = m · (v - (-v)) = 2 · m · v bo'ladi; impuls va energiyani bir xil narsa deb o'ylash; urilishdan keyingi massalarni qo'shishni unutish.

Amaliyot: 50 kg massali konkichi 10 kg jismni oldinga 4 m/s tezlik bilan itardi, u o'zi orqaga harakatlandi. Konkichining tezligini toping (boshida ikkalasi ham tinch edi). Javobingizni tekshiring: konkichi orqaga 0,8 m/s harakatlanishi kerak.$txt$,
 600, false),
('79a218cd-7034-4321-b27d-1332869da0b2','40f54f19-751f-4783-9599-db51e91a2c90',
 'Om qonuni va zanjirlar',
 'I = U ÷ R, ketma-ket va parallel ulanishning farqi.',
 0,'text',
 $txt$Om qonuni zanjirning uch asosiy kattaligini bog'laydi: I = U ÷ R. Bu yerda I — tok kuchi (amper, A), U — kuchlanish (volt, V), R — qarshilik (omda, Om). Matnning oxiriga qadar «A» harfi amperni bildiradi; mexanikadagi ish belgisi bilan chalkashtirmang.

Yechilgan misol 1. 12 V manbaga 4 Om qarshilik ulangan: I = 12 ÷ 4 = 3 A.

Ketma-ket ulanishda umumiy qarshilik qo'shiladi: R = R1 + R2. Parallel ulanishda esa teskari qiymatlar qo'shiladi: 1 ÷ R = 1 ÷ R1 + 1 ÷ R2.

Yechilgan misol 2 (ketma-ket). 4 Om va 6 Om ikkita qarshilik ketma-ket, manba 12 V.
R = 4 + 6 = 10 Om → I = 12 ÷ 10 = 1,2 A.
Har bir qarshilikdagi kuchlanish: U1 = 1,2 · 4 = 4,8 V, U2 = 1,2 · 6 = 7,2 V.
Tekshirish: 4,8 + 7,2 = 12 V ✓ — kuchlanishlar manbaga teng bo'lishi shart. Ketma-ket ulanishda tok kuchi hamma joyda bir xil.

Yechilgan misol 3 (parallel). Xuddi shu 4 Om va 6 Om parallel ulansin, manba yana 12 V.
1 ÷ R = 1 ÷ 4 + 1 ÷ 6 = 0,25 + 0,1667 = 0,4167 → R = 1 ÷ 0,4167 = 2,4 Om.
I = 12 ÷ 2,4 = 5 A.
Tekshirish tarmoqlar bo'yicha: har bir tarmoqqa to'liq kuchlanish tushadi, shuning uchun I1 = 12 ÷ 4 = 3 A, I2 = 12 ÷ 6 = 2 A, yig'indisi 3 + 2 = 5 A ✓.
Muhim xulosa: parallel ulanishda umumiy qarshilik eng kichik qarshilikdan ham kichik chiqadi (2,4 < 4 ✓), chunki tok uchun qo'shimcha yo'l ochiladi.

Amaliyot nuqtalari: ampermetr ketma-ket, voltmetr parallel ulanadi. Qisqa tutashuvda R nolga yaqinlashadi va I = U ÷ R keskin oshadi — shu sabab himoya vositalari kerak.

Keng tarqalgan xatolar: parallel formulada teskarisiga aylantirishni unutish (0,4167 ni javob deb qoldirish); ketma-ket ulanishda tok har bir elementda «bo'linadi» deb o'ylash; kuchlanish va tokni bir xil narsa deb hisoblash; qarshilik birligini yozmaslik.

Amaliyot: 8 Om va 8 Om li ikkita qarshilikni (a) ketma-ket, (b) parallel ulab, har bir holatdagi umumiy qarshilik va 24 V manbadan oqadigan tok kuchini toping. Ikkinchi holatda javob 4 Om va 6 A bo'lishi kerak.$txt$,
 600, false),
('6ef3e152-9357-4487-891d-0df8f443581a','40f54f19-751f-4783-9599-db51e91a2c90',
 'Elektr quvvati va energiya hisobi',
 'P = U · I va kWh: qurilma qancha «yeydi»?',
 1,'text',
 $txt$Elektr quvvati — energiya sarflanish tezligi: P = U · I. Om qonunidan ikki muhim variant chiqadi: P = I² · R va P = U² ÷ R. Ular bir xil narsaning turli shakllari — qaysi kattaliklar ma'lum bo'lsa, shuni tanlaysiz.

Yechilgan misol 1. 12 V manbaga 6 Om qarshilik ulangan.
Tok: I = 12 ÷ 6 = 2 A.
Quvvat: P = U · I = 12 · 2 = 24 Vt.
Tekshirish (boshqa formula bilan): U² ÷ R = 144 ÷ 6 = 24 Vt ✓, I² · R = 2² · 6 = 4 · 6 = 24 Vt ✓. Uch xil usul bir javob berdi — demak, hisob mustahkam.

Energiya quvvat va vaqt ko'paytmasi: E = P · t. Kundalik hayotda bu joulda emas, kilovatt-soatda (kWh) o'lchanadi: 1 kWh = 1000 Vt · 3600 s = 3 600 000 J = 3,6 MJ.

Yechilgan misol 2. Uy hisobi. 100 Vt yorug'lik manbai kuniga 5 soat yonsa:
Bir kun: 100 Vt × 5 soat = 500 Vt·soat = 0,5 kWh.
Oyina (30 kun): 0,5 kWh × 30 = 15 kWh.
To'lov = 15 kWh × sizning tarifingiz. Tarif raqamini bu kurs bermaydi — hisobingizni o'zingizning rasmiy hisob-varaqangizdagi qiymat bilan yakunlang. Xuddi shu vaqtda 15 Vt li LED chiroq ishlasa, 15 Vt × 5 soat = 75 Vt·soat = 0,075 kWh, oyiga 2,25 kWh — qariyb 6,7 marta kam (15 ÷ 2,25 = 6,67 ✓).

Yechilgan misol 3. Tok kuchini bilish nega muhim? Ko'plab mamlakatlarda uy tarmog'i kuchlanishi 220 V atrofida. 1100 Vt li isitgich uchun: I = P ÷ U = 1100 ÷ 220 = 5 A. Xuddi shu kuchlanishda 2200 Vt li qurilma esa 2200 ÷ 220 = 10 A tok oladi — shu sabab tok kuchi va simning o'tkazish qobiliyati birga ko'rib chiqiladi.

Keng tarqalgan xatolar: quvvat (Vt) bilan energiyani (kWh) almashtirish; vaqtni soatda emas, daqiqada qo'yish; «qurilma o'chirilgan bo'lsa ham, tarmoqqa ulangan» holatdagi kichik sarfni umuman hisobga olmaslik; P = U² ÷ R formulasi faqat shu kuchlanish qo'llanganida to'g'riligini unutish (qarshilik bir xil bo'lsa ham kuchlanish o'zgarsa, quvvat kvadratik o'zgaradi).

Amaliyot: uyingizdagi bir qurilmaning quvvatini toping (yozuvida ko'rsatilgan), kunlik ishlash vaqtini taxmin qiling va oylik kWh hamda tarifingiz bo'yicha sarfni hisoblang. Natijani ikkinchi qurilma bilan solishtiring.$txt$,
 600, false),
('4b4b841e-37c4-40a1-a648-5e67883096a8','40f54f19-751f-4783-9599-db51e91a2c90',
 'Optika: qaytish, sinish va linza',
 'Burchaklar normalga nisbatan o''lchanadi va linza formulasi.',
 2,'text',
 $txt$Yorug'lik qonunlarini qo'llashda eng ko'p xato burchakni noto'g'ri o'lchashdan chiqadi. Optikada barcha burchaklar sirtga emas, normalga (sirtda tik chizilgan chiziqqa) nisbatan olinadi.

Qaytish qonuni: tushish burchagi qaytish burchagiga teng (θ_tushish = θ_qaytish). Ko'zgu 30° burchak ostida nurni qaytarsa, u normalga nisbatan 30° da qaytadi, sirtga nisbatan esa 90 - 30 = 60°.

Sinish qonuni (Snell): n1 · sin θ1 = n2 · sin θ2. Bu yerda n — sinish ko'rsatkichi, n = c ÷ v, ya'ni yorug'likning vakuumdagi tezligining muhitdagi tezligiga nisbati.

Yechilgan misol 1. Yorug'lik tezligi oynada. n = 1,5 bo'lsa, v = c ÷ n = 3 · 10⁸ ÷ 1,5 = 2 · 10⁸ m/s. Suvda (n = 1,33): v = 3 · 10⁸ ÷ 1,33 ≈ 2,26 · 10⁸ m/s. Yorug'lik zichroq muhitda sekinlaydi — shuning uchun yo'nalishi o'zgaradi.

Yechilgan misol 2. Sinish burchagi. Havadan suvga 30° burchak ostida nur tushdi:
1 · sin 30 = 1,33 · sin θ2 → 0,5 = 1,33 · sin θ2 → sin θ2 = 0,5 ÷ 1,33 = 0,376 → θ2 ≈ 22°.
Javob mantiqan: nur zichroq muhitga o'tganda normalga yaqinlashadi (22° < 30° ✓).

Yechilgan misol 3. Linza formulasi: 1 ÷ F = 1 ÷ d + 1 ÷ f, bu yerda F — fokus masofasi, d — buyumgacha masofa, f — tasvrgacha masofa. F = 10 sm linza, buyum 30 sm masofada.
1 ÷ f = 1 ÷ 10 - 1 ÷ 30 = 0,1 - 0,0333 = 0,0667 → f = 15 sm.
Chiziqli kattalik Γ = f ÷ d = 15 ÷ 30 = 0,5 — tasvir buyumning yarmiga teng, teskari va haqiqiy (chunki f musbat chiqdi va d > F).

To'liq ichki qaytish: nur optik zichroq muhitdan siyrakroq muhitga o'tganda va tushish burchagi kritik burchakdan oshganda, nur butunlay orqaga qaytadi. Suv → havo: sin θ_k = 1 ÷ 1,33 = 0,752 → θ_k ≈ 49°.

Keng tarqalgan xatolar: burchakni sirtdan o'lchash; sin θ ni θ bilan chalkashtirish; nur yo'nalishini chizmasiz, faqat formula bilan «taxmin» qilish; tasvir haqiqiy yoki mavhum ekanini tekshirmaslik; sm ni m ga keltirmasdan formulaga qo'yish (linzada barcha masofalar bir birlikda bo'lsa, javob ham shu birlikda chiqadi).

Amaliyot: F = 20 sm bo'lgan yig'uvchi linza buyumdan 60 sm masofada. Tasvir masofasini va kattaligini hisoblang. Tekshirish uchun javobingizga qarang: tasvir 30 sm masofada, kattaligi 0,5 marta.$txt$,
 600, false),
('bbf6d098-8008-4521-a443-570d1f595662','40f54f19-751f-4783-9599-db51e91a2c90',
 'To''lqinlarga kirish: tovush va yorug''lik',
 'v = λ · f, davr, aks-sado va masofa hisoblari.',
 3,'text',
 $txt$To'lqin — modda ko'chmasdan energiya tashuvchi tebranish. Uchta asosiy kattalik bor: to'lqin uzunligi λ (m), chastota f (gerts, Gs) va tarqalish tezligi v (m/s). Ularni bitta formula bog'laydi: v = λ · f. Davr T — bir tebranishga ketadigan vaqt, T = 1 ÷ f.

Yechilgan misol 1. Tovush to'lqini. λ = 0,5 m, f = 680 Gs bo'lsa, v = 0,5 · 680 = 340 m/s. Bu havodagi tovush tezligiga yaqin qiymat — javob mantiqiy.

Yechilgan misol 2. Davr. Tarmoqdagi tok chastotasi 50 Gs bo'lsa, T = 1 ÷ 50 = 0,02 s, ya'ni 20 ms. Chastota va davr bir-biriga teskari: f oshsa, T kamayadi.

Yechilgan misol 3. Aks-sado. Odam qichqirdi va 2 s dan keyin aks-sado eshitdi. Tovush tosgacha borib qaytgan, ya'ni bosib o'tgan yo'li ikki baravar masofaga teng:
Umumiy yo'l = 340 · 2 = 680 m → tosgacha masofa = 680 ÷ 2 = 340 m.
Bu «vaqtni ikkiga bo'lish» qadami eng ko'p unutuladigan joy. Shunga o'xshash amaliy usul: chaqmoqni ko'rib, momaqaldiroqgacha bo'lgan masofani taxminlash uchun oradagi sekundni 3 ga bo'ling — tovush 340 m/s da harakatlangani uchun 3 s deyarli 1 km (340 · 3 = 1020 m ✓).

Yechilgan misol 4. Yorug'lik — elektromagnit to'lqin, vakuumda tezligi c = 3 · 10⁸ m/s. Quyoshgacha masofa taxminan 1,5 · 10¹¹ m. Vaqt: t = (1,5 · 10¹¹) ÷ (3 · 10⁸) = 500 s ≈ 8,3 daqiqa. Ya'ni Quyoshni biz 8 daqiqa oldingi holatida ko'ramiz.

Ikki muhim farq: tovush tarqalishi uchun modda muhit kerak (vakuumda tovush yurmaydi), yorug'likka esa muhit shart emas. Boshqa muhitga o'tishda to'lqinning chastotasi o'zgarmaydi, tezlik va to'lqin uzunligi o'zgaradi — λ = v ÷ f shunga ko'ra yangilanadi.

Keng tarqalgan xatolar: chastota va davrni almashtirib yuborish; aks-sadoda yagona yo'lni ikki marta hisoblamaslik; λ ni sm da berib, birlikni tekshirmaslik; tovush tezligini yorug'lik tezligi bilan solishtirmaslik (ular orasida million marta farq bor — shuning uchun chaqmoqni avval ko'ramiz, keyin tovushini eshitamiz).

Amaliyot: suv to'lqinlari har 4 s da bir marta qirg'oqqa yetib kelmoqda va qo'shni to'lqinlar orasidagi masofa 6 m. Ushbu to'lqinning chastotasini va tezligini hisoblang. Tekshirish: f = 0,25 Gs, v = 1,5 m/s bo'lishi kerak.$txt$,
 600, false);

-- Nashr holati: bu kurslar platformaning bepul kutubxonasi sifatida ochiladi.
UPDATE courses SET is_platform = true WHERE id IN (
  'ec729246-0a97-45d5-aff5-45b40ecc9550','7e2d4025-a743-4062-a092-6655456d7fc1'
);

COMMIT;
