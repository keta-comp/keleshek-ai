-- Bepul kutubxonaga qo'shiladigan 2 ta kurs: grafik dizayn (Figma) va hujjat madaniyati.
-- Kontent haqiqiy o'quv materiali; reyting/sharh/akkaunt raqamlari ixtiro qilinmagan
-- (NULL/0 qoladi), sertifikat va daromad bo'yicha va'dalar yo'q, rasmiy OTM/tarif
-- faktlari umumiy tamoyil sifatida berilgan.
-- Muallif: platforma egasining profili (keyin haqiqiy o'qituvchiga o'tkazilishi mumkin).
-- Idempotent: shu uuid'li yozuvlar avval o'chiriladi, keyin qo'shiladi.
BEGIN;

DELETE FROM lessons WHERE module_id IN (
  '17aa3687-cad8-4a25-a371-845bbae03e10','6149f6a2-b292-47d7-9bb2-1b3cc8b27cbf','6ab40710-9334-40b6-ab65-4aad8eaca8c3',
  '29440d3a-8055-4a61-97a4-6be65bc7962e','1d4f9dfd-f299-4494-b788-ae72a9848fb0','3d74e7ae-82ac-4f3d-b047-728ac00bfc49'
);
DELETE FROM course_modules WHERE course_id IN (
  'f1e9998a-7166-4b2b-8453-cdb336a399eb','aee30d72-5251-4ddc-a7ad-0778547d6f72'
);
DELETE FROM courses WHERE id IN (
  'f1e9998a-7166-4b2b-8453-cdb336a399eb','aee30d72-5251-4ddc-a7ad-0778547d6f72'
);

INSERT INTO courses (id, teacher_id, title, description, category, price, is_free, has_certificate, status, moderation_status) VALUES
('f1e9998a-7166-4b2b-8453-cdb336a399eb','160a6012-e5a4-4854-afac-d22f1969de3b',
 'Grafik dizayn: Figma bilan interfeys yaratish',
 'Dizayn — bu chiroyli rasm emas, muammoni aniq yechish. Bu kursda Figma muhitini noldan o''rganib, rang, tipografiya va bo''shliq qoidalarini, avtolayout va komponentlar bilan to''g''ri tuzilgan ekranlarni yasaysiz. Oxirida tayyor mobil ilova ekranlari, ishlaydigan prototip va portfoliogingizga qo''yadigan holda hikoyasi bo''ladi.',
 'Dizayn', 0, true, true, 'published', 'approved'),
('aee30d72-5251-4ddc-a7ad-0778547d6f72','160a6012-e5a4-4854-afac-d22f1969de3b',
 'Hujjat madaniyati: CV, motivatsion xat va ariza',
 'OTMga yoki birinchi ishga hujjat topshirish — alohida ko''nikma. Bu kursda CV bo''limlarini to''g''ri tuzishni, tajriba kam bo''lsa ham kuchli tarafdor yozishni, motivatsion xatning manti''g''ini, faylni nomlash va ariza maydonlari bilan ishlashni amaliy mashqlar bilan o''rganasiz. Har dars oxirida aniq topshiriq bor.',
 'Boshqa', 0, true, true, 'published', 'approved');

INSERT INTO course_modules (id, course_id, title, description, order_index) VALUES
('17aa3687-cad8-4a25-a371-845bbae03e10','f1e9998a-7166-4b2b-8453-cdb336a399eb','Dizayn nima va Figma bilan tanishuv','Vizual ierarxiya, rang, tipografiya va muhit bilan birinchi ishlash',0),
('6149f6a2-b292-47d7-9bb2-1b3cc8b27cbf','f1e9998a-7166-4b2b-8453-cdb336a399eb','Ekran yasash: layout, komponentlar, rasmlar','Bo''shliq setkasi, avtolayout, qayta ishlatiladigan elementlar',1),
('6ab40710-9334-40b6-ab65-4aad8eaca8c3','f1e9998a-7166-4b2b-8453-cdb336a399eb','Prototip, topshirish va portfolio','Ekranni sinash, ishni ko''rsatib berish va holda hikoyasi',2),
('29440d3a-8055-4a61-97a4-6be65bc7962e','aee30d72-5251-4ddc-a7ad-0778547d6f72','CV: tuzilish va to''g''ri mazmun','Bo''limlar, tajribasiz kuchli yozuv va xatolarni tuzatish',0),
('1d4f9dfd-f299-4494-b788-ae72a9848fb0','aee30d72-5251-4ddc-a7ad-0778547d6f72','Motivatsion xat va portfolio','Xat manti''g''i, moslash, ish namoyishi va fayl madaniyati',1),
('3d74e7ae-82ac-4f3d-b047-728ac00bfc49','aee30d72-5251-4ddc-a7ad-0778547d6f72','Ariza, tekshiruv va birinchi qadam','Maydonlar bilan ishlash, nazorat ro''yxati va suhbatga tayyorgarlik',2);

INSERT INTO lessons (id, module_id, title, description, order_index, content_type, text_content, video_duration, is_preview) VALUES
-- ===== Kurs 1: Grafik dizayn: Figma bilan interfeys yaratish =====
('3e20649d-060b-470f-a306-cc2f985ae24b','17aa3687-cad8-4a25-a371-845bbae03e10',
 'Dizayn nima — va interfeys qanday o''qiladi?',
 'Dizaynni bezak emas, muammo yechimi sifatida ko''rishni boshlaymiz.',
 0,'text',
 $txt$Ko'pchilik dizaynni «chiroyli qilish» deb o'ylaydi. Amalda dizayn — bu aniq maqsadga xizmat qiladigan qarorlar yig'indisi: odam ekranda nimani birinchi ko'rashi kerak, qaysi tugma asosiy, qaysi matn ixtiyoriy. Chiroyli ko'rinish shu qarorlar to'g'ri bo'lganda o'zidan keladi.

Interfeys — bu foydalanuvchi va mahsulot o'rtasidagi aloqa vositasi. Har bir ekranning bitta asosiy vazifasi bo'ladi: biror narsani ko'rsatish, biror narsani qidirish, yoki biror qarorni qabul qildirish. Ekran ochilganda ko'zingiz birinchi qayerga tushdi? Ana shu birinchi nuqta — dizaynerning qarori. Agar u ekranning vazifasiga mos bo'lmasa, interfeys yomon ishlaydi, ranglar qanchalik yoqimli bo'lishidan qat'i nazar.

Ikki atamani ajratib olaylik. UI (interfeys dizayni) — tugmalar, matn, rang, joylashuv kabi ko'rinadigan qism. UX (foydalanuvchi tajribasi) — odamning maqsadiga qanday yo'l bilan yetishi: nechta qadam, qayerda chalg'iydi, qachon xafa bo'ladi. Boshlang'ich bosqichda UI bilan kuchliroq shug'ullanasiz, lekin har qarorda «bu odamga qanday yordam beradi?» degan savolni berish odatga aylanishi kerak.

Endi oddiy misol. Katta internet do'konining sahifasiga kirib, mahsulot rasmining tagiga qarang: narx, nomi va «savatga» tugmasi qayerda? Ular bir-biriga yaqin, tugma esa eng ko'zga tashlanadigan rangda. Bu tasodifiy emas — yaqinlik (bir guruhdagi elementlar yaqin joylashadi) va kontrast (asosiy harakat ikkinchi darajalardan ko'proq diqqat tortadi) qoidalari. Shu ikkita qoidani bilib, siz istalgan interfeysni «o'qiy» olasiz: nima asosiy, nima qo'shimcha, nima ortiqcha.

Keng tarqalgan xatolar: birinchi darsda tayyor chiroyli namunalarni ko'chirib olish va nega shunday qilinganini so'ramaslik; «menda did yo'q, dizayner bo'la olmayman» deb o'ylash (did — ko'rish va mashq natijasi, tabiatdan berilgan narsa emas); va dizaynni rasm chizish bilan chalkashtirish. Interfeys yasash uchun rasm chiza bilish shart emas.

Amaliyot: har kuni ishlatadigan uchta ilovangizni oching va har biri uchun yozing: (1) bu ekranning bitta vazifasi nima, (2) ko'zingiz birinchi qaysi elementga tushdi, (3) o'sha element vazifaga mosmi? Keyin shu uchta ilovada sizni eng ko'p chalg'itgan yoki sekinlashtirgan bitta joyni yozing — u 3-modulda sizning «yaxshilangan» loyihangizga aylanishi mumkin.$txt$,
 420, true),
('f88a09a3-bb35-435c-ac29-1e1265eaa0bf','17aa3687-cad8-4a25-a371-845bbae03e10',
 'Figma muhiti: sahifalar, freymlar va panellar',
 'Asbobni tanish: fayl tuzilmasi, qatlamlar paneli va freym tushunchasi.',
 1,'text',
 $txt$Figma — interfeys yasash uchun brauzerda ishlaydigan asbob. Siz uchun muhimi: asosiy imkoniyatlari bepul rejada ham mavjud, lekin ba'zi murakkab funksiyalar uchun pullik versiyasi bo'lishi mumkin — ishni ko'rish uchun shu bepul doira kifoya.

Figma fayli bir necha darajadan iborat. Fayl (file) — bu sizning loyihangiz. Ichida sahifalar (page) bo'ladi — ular chap yuqoridagi ro'yxatdan almashtiriladi. Boshlang'ichda sahifalarni ko'paytirmang: masalan, «Ish», «Tadqiqot», «Yakuniy» degan uchta kifoya.

Eng muhim tushuncha — freym (frame). Freym — bu ekran. Mobil ilova uchun tayyor o'lchamlar ro'yxati chapdagi panelda berilgan, kompyuter sahifasi uchun ham shunday. Freym ichiga joylashtirilgan narsa freym chegarasida kesiladi, ya'ni u haqiqiy telefon ekrani kabi xatti-harakat qiladi. Oddiy to'rtburchak (rectangle) esa shunchaki rasm — u ekran vazifasini bajarmaydi. Shuning uchun dizaynni har doim freym ustiga quring, bo'sh mato (canvas) ustiga emas.

Chapdagi panel — qatlamlar (layers) ro'yxati: freym ichidagi har bir element shu yerda ko'rinadi va daraxt shaklida guruhlanadi. O'ngdagi panel — tanlangan elementning xossalari: o'lcham, rang, burchak radiusi, matn shrifti va hokazo. Markazdagi katta maydon — ish maydoni. Zoom uchun Ctrl bilan sichqoncha g'ildiragi, butun faylni ko'rish uchun Shift+1, tanlangan narsaga yaqinlashish uchun Shift+2 tugmalarini odat qiling.

Keng tarqalgan xatolar: qatlamlarga nom bermaslik («Frame 47», «Rectangle 12» bilan ikki kundan keyin o'zingiz ham yo'ltopa olmaysiz); bitta katta freymga butun ilovani siqish; elementlarni guruhlamaslik (Group emas, keyinroq o'rganadigan Frame ichiga solish ma'qul); va o'lchamlarni ko'z bilan belgilash. Yaxshi odat: har bir freym va muhim guruhga ma'noli nom berish — masalan, «Bosh sahifa / Kartochka / Narx».

Amaliyot: Figma'da yangi fayl oching, uchta sahifa yarating va ularni yuqoridagi nomlar bilan atang. «Ish» sahifasiga telefon o'lchamidagi uchta freym qo'ying va ularni «01 Bosh sahifa», «02 Ro'yxat», «03 Batafsil» deb nomlang. Har bir freym ichiga bittadan matn va to'rtburchak solib, qatlamlar panelida hammasiga ma'noli nom bering. Nomlanmagan bitta qatlam ham qolmasin.$txt$,
 480, false),
('51a9680c-96e3-4074-8ac6-19ab569c5166','17aa3687-cad8-4a25-a371-845bbae03e10',
 'Rang, tipografiya va vizual ierarxiya',
 'Ko''z qanday o''qiydi: kontrast, shrift o''lchamlari va ikki xil shrift qoidasi.',
 2,'text',
 $txt$Ikita ekrani solishtiring: birida hamma narsa bir xil ko'rinishda, ikkinchisida sarlavha katta, asosiy tugma rangli, qolgan joy ochiq. Ikkinchisi «dizayn qilingan» tuyuladi. Sababi — ierarxiya: o'quvchi bir qarashda «bu eng muhimi», «bu ikkinchi daraja», «bu servis matni» deb ajratadi. Vizual ierarxiya to'rt vosita bilan quriladi: o'lcham, og'irlik (qalinlik), rang va joylashuv (bo'shliq).

Rang bilan boshlashning eng oson yo'li — cheklash. Bitta loyihaga bitta asosiy (aksent) rang, uch-to'rtta neytral rang va bitta xato/muammo rangi yetadi. Neytral ranglar — oqdan kulranggacha bo'lgan ketma-ketlik: sahifa foni, kartochka foni, asosiy matn, yordamchi matn. Asosiy rang faqat muharakat uchun ishlatilsa, u haqiqatan «bosilsin» joyini ko'rsatadi; hamma joyda ishlatilsa — hech qaysi joyi asosiy bo'lmaydi. Matn va fon kontrastini tekshirishning oddiy usuli: ekranni uzoqdan ko'zingiz qisib qarang — barcha muhim yozuvlar o'qiladigan bo'lsa, kontrast yetarli. Och kulrang ustiga och kulrang matn — boshlang'ichdagi eng ko'p uchraydigan xato.

Tipografiyada ikki xil shrift oilasi ko'pincha yetarli, ba'zan bittaning o'zi ham yetadi. Muhimi shriftning nomi emas, shkalasi: masalan, 32 (sarlavha), 20 (bo'lim sarlavhasi), 16 (asosiy matn), 13 (yordamchi yozuv). Har bir keyingi daraja aniq ko'rinadigan farq bilan o'sishi kerak — 16 va 17 farqi o'quvchi uchun mavjud emas. Matn qatorlari juda uzun bo'lmasin: keng ekranda matnni ustunlarga bo'lish o'qishni yengillashtiradi.

O'zbek tilida yozuvda nuqtalar va tutash belgilar e'tiborga olinadi — tanlagan shriftingizda o', g' belgilari qo'yilgan so'zlar to'g'ri ko'rinishini tekshiring, chunki ba'zi shriftlarda ular chalkash chiqadi.

Keng tarqalgan xatolar: bitta ekranda beshta turli rang; markazlashtirilgan hamma matn (ro'yxat va kartochkalarda chapdan tekislash o'qishni tezlashtiradi); barcha matn qalin; dekorativ shrift bilan asosiy matn yozish.

Amaliyot: yangi freym oching va unga «uslub kartasi» tuzing: bitta aksent rang, uchta neytral rang, to'rtta matn uslubi (yuqoridagi o'lchamlar bilan) va har biriga nom bering. So'ng shu kartani ishlatib, bir bo'limni to'ldiring: sarlavha, ikki qator matn, yordamchi yozuv va bitta tugma.$txt$,
 540, false),
('174e28e7-9c20-47b2-8557-0c5c4fdedbe2','17aa3687-cad8-4a25-a371-845bbae03e10',
 'Bo''shliq va setka: tartibning ko''rinmas qoidasi',
 '8 ga karrali qadamlar, tashqi chekralar va yaqinlik printsipi.',
 3,'text',
 $txt$Ikki ekran bir xil elementlardan tuzilgan, lekin biri «toza», ikkinchisi «chirrandi» ko'rinadi. Farq odatda rangda emas, bo'shliqda.

Tartibning asosiy qoidasi — yaqinlik: bog'liq elementlar yaqin, bog'liq bo'lmagan elementlar uzoq joylashtiriladi. Sarlavha o'z matniga yaqin bo'ladi, lekin keyingi bo'limdan uzoqda. Agar hamma masofa bir xil bo'lsa, o'quvchi guruhlanishni sezmaydi — ekran guruhlanmagan, tekis bloqqa aylanadi. Shuning uchun masofa «ixtiyoriy» emas, ma'noli: u «bulardan qayerda tugaydi, yangisi qayerdan boshlanadi» degan savolga javob beradi.

Masofalarni tartibga solishning standart usuli — o'lchov shkalasi. Eng ko'p ishlatiladigan usul: 4 yoki 8 ga karrali qiymatlar, ya'ni faqat 8, 16, 24, 32, 48 kabi sonlar. Bu bir necha sabab bilan ishlaydi: birinchidan, sizda tanlov kamayadi, tez ishlaysiz; ikkinchidan, natija avtomatik ravishda izchil ko'rinadi; uchinchidan, ekranni kattalashtirganda yoki o'lchamni o'zgartirganda nisbatlar buzilmaydi. Har bir kartochkani «qo'l bilan» tekislashga urinishdan bu soddaroq.

Gorizontal yo'nalishda setka (grid) ishlaydi. Mobil ekranda odatda chap va o'ngdan bir xil tashqi chekra (masalan, 16 yoki 24) qo'yiladi va ustunlar oralig'i (gutter) barqaror bo'ladi. Kompyuter sahifasida 12 ustunli setka keng qo'llaniladi: elementlar ustunlar soni bilan o'lchanadi, ikki yoki uch ustunli bloklar quriladi. Setka — bu panjara ko'rinishidagi yordamchi chiziqlar, ular yakuniy ishga tushmaydi, lekin sizni tekislaydi.

Keng tarqalgan xatolar: har bir elementga yangi masofa o'ylab topish (13, 21, 27 kabi sonlar paydo bo'ladi); elementlar orasidagi masofa ichki masofadan kichik bo'lib qolishi (o'quvchi ularni bir blokm deb o'ylaydi); matn bloklarining zich joylashuvi — nafas oladigan joy ko'rinishni yaxshilaydi; va chekralarni unutmash — mobil ekranda qirriga yopishgan tugma bosish uchun qulay emas.

Amaliyot: oldingi darsdagi uslub kartangizni yangi qoida bilan qayta tuzing. Faqat 8, 16, 24, 32 qiymatlaridan foydalaning: tashqi chekra 24, bo'limlar orasi 32, sarlavha bilan matn orasi 8, kartochka ichki bo'shlig'i 16. Chap panelga 12 ustunli setka qo'shib, tekislikni ko'z bilan tekshiring: barcha bloklar ustun chetlariga tegishi kerak.$txt$,
 480, false),
('463699d0-493c-4764-b0b9-285ca9091198','6149f6a2-b292-47d7-9bb2-1b3cc8b27cbf',
 'Birinchi ekran: qoralamadan to''za ishga',
 'Vazifani aniqlash, ro''yxat tuzish, qoralama va bezak — to''rt bosqich.',
 0,'text',
 $txt$Endi birinchi to'liq ekran yasaymiz. Loyihani butun kurs davomida olib borasiz: o'zingizga kerakli, tushunarli mavzu tanlang — masalan, «o'qish uchun kitob ro'yxati», «imtihonga tayyorgarlik jadvali» yoki «maktab tadbirlari kuntaqvimi». Mavzu sizga qiziq bo'lsa, qarorlar oson qabul qilinadi.

To'rt bosqichni tartib bilan bajaring — aksincha qilish eng keng tarqalgan xato.

1-bosqich: vazifa. Bir gap yozing: «Bu ekran foydalanuvchiga ____ qilishga yordam beradi». Masalan: «...kechqi qaysi kitobni o'qishimni tanlashga». Bu gapni yozmasangiz, keyinchalik ekranga keraksiz bloklarni qo'sha boshlaysiz.

2-bosqich: kontent ro'yxati. Qog'ozga (yoki Figma'da oddiy matn bilan) ekranda nimalar bo'lishi kerakligini yozing: sarlavha, qidiruv maydoni, kitob kartochkalari (muallif, holat, sahifa soni), quyidagi navigatsiya. Hozircha dizayn haqida o'ylamang — faqat ro'yxat.

3-bosqich: qoralama (wireframe). Kulrang to'rtburchaklar va oddiy chiziqlar bilan joylashuvni quring. Matn o'rniga yupqa chiziqlar, rasm o'rniga ha shaklli to'rtburchak ishlatish tezroq. Bu bosqichda maqsad — tartibni topish, chiroyini emas. Bir nechta variant qiling va solishtiring.

4-bosqich: uslub. Faqat shundan keyin rang, shrift, radius va soyani qo'shasiz — oldin tuzgan uslub kartangizdan foydalanib.

Mobil ekran uchun tartib: yuqorida holat satri (soat, signal) uchun joy qoldiring, sarlavhani pastroq boshlang, asosiy harakatni bosh barmaq yetadigan pastki qismga joylashtiring. Chekkaga yopishgan element qulay emas.

Keng tarqalgan xatolar: darhol chiroyli kartochka chizishni boshlash (keyin struktura buziladi); bitta ekranga beshta «asosiy» tugma qo'yish; ro'yxatda nima borligini yozmasdan freymni to'ldirish; va haqiqiy matn o'rniga «Lorem ipsum» qoldirish — uzunligi boshqacha bo'lgani uchun joylashuv yashirincha buziladi. O'zbek tilidagi haqiqiy, uzunroq yozuv bilan tekshiring.

Amaliyot: tanlagan ilovangizning bosh ekranini to'rt bosqichda yasang. Freym o'lchami — telefon. Kamida: yuqori panel, bitta kirish maydoni yoki filtr, uchta kartochka, pastki navigatsiya. Barcha matn haqiqiy bo'lsin. Bo'sh joyga tayyor holatni ham qo'shib qo'ying — keyingi darsda uni komponentga aylantiramiz.$txt$,
 540, false),
('601e9248-2221-42f9-9465-00d5abed5c17','6149f6a2-b292-47d7-9bb2-1b3cc8b27cbf',
 'Avtolayout: o''lcham o''zgarsa ham buzilmaydigan bloklar',
 'Uch o''lcham holati, oraliq va ichki bo''shliqni bir martaga sozlash.',
 1,'text',
 $txt$Elementlarni qo'lbella joylashtirsangiz, matn uzunroq bo'lsa yoki ekran kengaytirilsa — hammasi siljiydi. Avtolayout (auto layout) shu muammoni yechadi: siz blokning yo'nalishi, elementlar orasidagi masofa va ichki bo'shliqni bir marta belgilaysiz, qolganini asbob o'zi hisoblab beradi.

Ishlatish: bir nechta elementni tanlab, Shift+A bosing. Paydo bo'lgan blok ikki xil yo'nalishda ishlaydi — gorizontal yoki vertikal. Sozlamalar: elementlar orasidagi masofa (gap), to'rt tomonlama ichki bo'shliq (padding), tekislash (chap, markaz, o'ng), va blokning o'zi qanday o'sishi.

Uch muhim o'lcham holati bor. Fixed — belgilangan kenglik; ichidagi kontentga qaramaydi, o'lchami o'zgarmaydi. Hug — blokning o'lchami ichidagi kontentga qarab cho'ziladi yoki qisqaradi: matn uzun bo'lsa blok ham uzun bo'ladi. Fill — blok ota-blokda qolgan joyni egallaydi: masalan, kartochkada matn bloki Fill bo'lsa, rasm qanchalik katta bo'lishidan qat'i nazar, matn qolgan joyni oladi. Shu uchtani tushunish — avtolayoutning 80 foizi.

Ichma-ich bloklar: katta blok vertikal, ichidagi qatorlar gorizontal bo'ladi. Masalan, kartochka — vertikal avtolayout (rasm, sarlavha, muallif, holat); sarlavha bilan tugma qatori — gorizontal. Bu daraxt tuzilishi keyinchalik kodga o'tkazilganda ham xuddi shunday ko'rinadi, shuning uchun uni odat qiling.

Keng tarqalgan xatolar: avtolayout yo'q blokda faqat masofani qo'l bilan sozlash (bitta qiymatni o'zgartirsiz, butun sahifa yuradi); Fill o'rniga Fixed qo'yib, matn kesilib qolishi; hamma blokka bir xil padding; va keraksiz guruhlarni ko'paytirib, paneldan yo'l topolmaslik. Bitta tekshiruv: freym kengligini sichqoncha bilan tortib o'zgartiring — dizayningiz buzilmasligi kerak.

Amaliyot: oldingi darsdagi bosh ekraningizni to'liq avtolayout'ga o'tkazing. Kartochkalarning ichki bo'shligi 16, orasidagi masofa 12, matn bloki Fill bo'lsin. So'ng freym kengligini 30 pikselga o'zgartiring va tekshiring: hech narsa ustma-ust tushmadi, uzilmadi, chekraga yopishmadi. Uchinchi kitob sarlavhasini ikki qatorga uziladigan qilib yozing — bloklarning hammasi shunga moslashishi kerak.$txt$,
 540, false),
('3a2e0c21-efed-4343-b72f-70edc229f621','6149f6a2-b292-47d7-9bb2-1b3cc8b27cbf',
 'Komponentlar va variantlar: takrorlanuvchi elementlar',
 'Bitta tugmadan butun interfeys tili: asl nusxa, nusxa va holatlar.',
 2,'text',
 $txt$Ekranda o'nlab tugma bo'lsa va rangni o'zgartirish kerak bo'lsa — bittadan qidirish o'rniga komponent tizimi bir joydan o'zgartiradi.

Komponent — bu «asl nusxa» (main component). Undan yaratilgan har bir element — nusxa (instance). Asl nusxani o'zgartirsangiz, barcha nusxalar yangilanadi. Interfeysda komponent bo'lishi mumkin bo'lgan narsalar: tugma, kiritish maydoni, kartochka, belgi (badge), navigatsiya punkti, panel. Qoida oddiy: bir element ikki marta takrorlansa — u komponent bo'lishga arziydi.

Nusxa ichida ba'zi narsalarni o'zgartirish mumkin: matn yozuvi, ko'rinish holati. Bu «mahalliy o'zgartirish» (override) deb ataladi. Lekin hamma narsani override qilsangiz, komponentning ma'nosi yo'qoladi — izchillik uchun tashqi ko'rinish asl nusxadan kelishi kerak.

Variantlar — bir komponentning turli holatlari. Tugma uchun real misol: «asosiy» (to'ldirilgan rangda), «ikkinchi» (faqat chekkali), «xavfli» (o'chirish uchun) va o'lcham bo'yicha katta/kichik. Qo'shimcha holatlar: bosilgan, bloklangan (disabled), yuklanmoqda. Variantlar bir freym ichida to'g'ri tartib bilan saqlanadi va nusxani tanlab, o'ng paneldagi ro'yxatdan almashtiriladi. Matn uzunligi bilan muammo bo'lmasligi uchun tugma ichini avtolayout bilan yarating.

Nom berish odati ham muhim: «Tugma / Asosiy / Katta» shaklidagi nomlar panelni o'qishni osonlashtiradi va kattaroq loyihalarda chalkashlikning oldini oladi.

Keng tarqalgan xatolar: komponentni nusxalab, keyin alohida «frame» sifatida ishlatish (keyin o'zgarish tarqalmaydi); har bir holat uchun yangi komponent yaratish (variantlar bitta komponent ostida yig'ilishi kerak); kartochkaning matnini ham override qilib, keyin qaysi ko'rinish standart ekanini unutish; va ikonkalarni komponent qilmay, chiziqlarni qayta-chizish.

Amaliyot: ekraningizdagi tugmani komponentga aylantiring va uch variant qo'shing: asosiy, ikkinchi, bloklangan. Keyin kartochkani ham komponent qiling va ikki variant bilan: kitob o'qilgan va o'qilmagan holati. Barcha nusxalarni ekranga joylab, asl nusxaning aksent rangini o'zgartiring — hamma joyda bir vaqtda o'zgarganini tekshiring.$txt$,
 540, false),
('7282c513-aab2-4994-bca3-f24f3e44f330','6149f6a2-b292-47d7-9bb2-1b3cc8b27cbf',
 'Rasmlar, ikonkalar va vizual detallar',
 'Izchil ikon to''plami, rasm kesish va soyani me''yorida ishlatish.',
 3,'text',
 $txt$Rasm va ikonka — ekranni tirik ko'rsatadigan qism, lekin eng tez buziladigan qism ham.

Rasm bilan ishlash. Freym yoki to'rtburchak ichiga rasmni joylash uchun «mask» usuli ishlatiladi: rasm figura ostiga qo'yiladi va u figura shaklida ko'rinadi — shunday qilib istalgan burchak radiusiga moslashtirasiz. Rasmsiz prototip bosqichida kulrang to'rtburchak va ikonka qo'yish yetarli, lekin mijozga ko'rsatayotgan bo'lsangiz, rasmsiz qoldirmang.

Ikita muhim cheklov. Birinchisi — huquq: internetdan olingan har qanday rasmni ishlatish mumkin emas, ayniqsa portfolioga qo'yilgan ishda. Ruxsat berilgan (bepul tarqatiladigan) to'plamlardan foydalaning va manbani yozib qo'ying. Ikkinchisi — sifat: kichik rasmni kattalashtirish «shilib» ko'rinadi, cho'zilgan (nisbati buzilgan) rasm esa darrov seziladi. Kartochkada nisbatni bir xil saqlang: masalan, hamma rasm 4:3 yoki 1:1.

Ikonkalar. Bir loyihada bitta uslubdagi to'plamdan foydalaning: chiziq qalinligi (masalan, 1.5 yoki 2), burchaklari (yumshoq yoki o'tkir), to'ldirilgan yoki bo'sh bo'lishi — barchasi bir xil. Turli to'plamlarni aralashtash — ko'zga urilmaydigan, lekin «biror narsa noto'g'ri» tuyg'usini beradigan eng aniq belgi. Ikonka hajmi odatda 24x24, uni 16 yoki 20 ga kichraytirganda chiziqlar yo'q bo'lib qolmasligini tekshiring. Yonida matn bo'lsa, matnning o'rtasiga tekislang, pastki chetiga emas.

Soya, radius va shaffoflik — bu detallar — miqdor masalasi. Yumshoq soya chuqurlikni beradi, kuchli soya esa «arzon» tuyuladi. Radius hamma joyda bir xil bo'lsa yaxshi: masalan, kartochkalar 12, tugmalar 8, kichik belgilar 4. Ko'p dizayner bitta loyihada uch xil qiymatdan ko'paytirmaydi.

Keng tarqalgan xatolar: ikonka ichida turli o'lcham va qalinlik; matn ustiga tushirilgan rasm va kontrastning yo'qolishi (bunday holda matn ostiga yarim shaffof qatlam qo'ying); rasm o'rniga emojilar bilan ish tutish (namoyishda nojo'ya ko'rinadi).

Amaliyot: kartochkangizga rasm joylasqing (mask orqali, 4:3), yoniga uchta bir uslubdagi ikonka qo'shing va radiusni 12 ga tekislang. So'ng ekranni uzoqdan ko'ring: ikonka qalinliklari va masofalar bir xilmi? Bir xil bo'lmagan bitta joyni topib, tuzating.$txt$,
 420, false),
('a9077a0d-ba58-4e0b-ad94-5311b915ffca','6ab40710-9334-40b6-ab65-4aad8eaca8c3',
 'Prototip: ekranlarni bog''lash va sinash',
 'Oqimlar, triggerlar, animatsiya va boshqa odam bilan kichik sinov.',
 0,'text',
 $txt$Statik ekran — bu rasm. Prototip — bu undan foydalanish. Prototip sizga g'oyani hujjat orqali emas, amalda tekshirish imkonini beradi, va eng qimmat narsa — o'zingiz ko'rmaydigan xatolarni ochib beradi.

Bog'lash. O'ng panelda Prototype rejimiga o'ting, elementni tanlab, undan chiqadigan ko'k «tutash»ni boshqa freymga torting. Sozlamalar: trigger (bosish, bosib turish, sichqoncha ustiga kelish) va amallar (ekranni ochish, orqaga qaytish, yuqoriga surish, o'sha joyda qolish). Har bir o'tish uchun animatsiya tanlanadi: «Instant» — tez va aniq, «Smart Animate» — bir xil nomli elementlarni silliq ko'chiradi. Smart Animate ishlashi uchun ikkala ekranda ham umumiy element bir xil nom bilan va bir xil darajada bo'lishi kerak — ko'p hollarda animatsiyaning «ishlamasligi» shu nom xatosi.

Mantiqni to'liq quring: asosiy oqim (bosh sahifa → ro'yxat → batafsil → tasdiqlash) va qaytish yo'li. Agar foydalanuvchi «batafsil» ekranidan chiqib ketishni istasa, qayerga qaytadi? Back tugmasi qayerda? Bu savollar qog'ozda ko'rinmaydi, prototipda darrov ko'rinadi.

Ekran holatlarini ham unutmang: bo'sh holat (hech narsa yo'q), xato holati (yuklanmadi), yuklanayotgan holat (skelet yoki aylana). Faqat «hamma narsa bor» holatini chizish — boshlang'ich xatosi.

Sinash. O'ng yuqoridagi Play tugmasi brauzerda ochiladi; telefonda sinash uchun Figma ilovasini o'rnatib, faylni ochishingiz mumkin (imkoniyatlar hisobiga qarab cheklangan bo'lishi mumkin). Asosiy usul — boshqa odamga berish. Tanishga telefonni berib, aniq vazifa ayting: «Kechki o'qimoqchi bo'lgan kitobingizni toping va ro'yxatga qo'shing». Keyin jim turing va yozmang — izoh bermang. Qayerda to'xtadi, qayerda noto'g'ri tugmani bosdi, qayerda «bu nima?» deb so'radi — sinovingizning eng qimmat qismi shu.

Keng tarqalgan xatolar: prototipga hamma elementni bog'lab chiqish (har bir bo'sh joy «bosiladi» bo'lib qoladi); animatsiyani bezak uchun qo'shish; o'z izohingiz bilan sinash (shu bilan test buziladi); va natijani yozmaslik — ertaga unutib qo'yasiz.

Amaliyot: to'rt ekranni bir oqimga bog'lang va Smart Animate bilan kamida bitta silliq o'tish qo'shing. Bitta «bo'sh holat» ekrani yarating. So'ng bitta odamga 5 qadamli vazifa bering va uch narsani yozing: qayerda chalg'ishdi, nimani tushunmadilar, qaysi yozuv o'qilmadi.$txt$,
 480, false),
('2f39502c-c687-49c2-88fc-ba728fcdfb93','6ab40710-9334-40b6-ab65-4aad8eaca8c3',
 'Ishni topshirish: nomlash va tekshiruv ro''yxati',
 'Faylni boshqa odam tushunadigan holatga keltirish.',
 1,'text',
 $txt$Dizaynni yakunlash — faylni «men tushunadigan» holatdan «boshqa odam tushunadigan» holatga keltirish. Bu bosqich ko'pincha tashlab ketiladi, holbuki aynan shu qism sizni ishonarli ko'rsatadi.

Nomlash. Sahifalar, freymlar, komponentlar — hammasiga ma'noli nom. «Frame 128» emas, «Batafsil / Kitob / Yuqori qism». Versiyalar uchun «final», «final2», «eng oxirgi» kabi nomlar ishlatmang — bitta ishlayotgan fayl va bitta «tasdiqlangan» nusxa bo'lsin.

Tuzilish. Freymlarni gorizontal qatorlar bo'yicha tartiblang: oqim chapdan o'ngga o'qilsin. Har bir ekranning ustiga kichik yozuv bilan raqam va nom qo'ying («01 Bosh sahifa»). Keraksiz vaqtinchalik qoralama elementlarni alohida sahifaga chiqaring yoki o'chiring.

Izohlar. Ekranda ko'rinmaydigan qarorlarni yoniga yozib qo'ying: «bu ro'yxat bo'sh bo'lsa, shu matn ko'rinadi», «bu yerda 5 tadan ko'p bo'lsa, gorizontal suriladi». Bunday izohlar — savol-javob vaqtini tejaydi.

O'lcham va formatlarni tekshirish. Matnlar haqiqiy (uzunroq) matn bilan tekshirilganmi? Kichik ekran o'lchamida ham elementlar ustma-ust tushmaydimi? Bosish uchun yetarli joy bormi (juda kichik bosish maydoni — mobilning eng tez uchraydigan muammosi)? Kontrast yetarlimi?

Eksport. Rasm kerak bo'lsa PNG, ikonka va vektor belgilar uchun SVG formati ishlatiladi. Eksportdan oldin elementni freym ichida tekshiring — tashqariga chiqqan qismi kesiladi.

Ushbu bosqichda halollik ham muhim: agar ish jamoaviy bo'lsa, o'z hissangizni aniq belgilang. Boshqaning ishini «men qilgan» deb ko'rsatish — nafaqat etikaga, keyinchalik suhbatda ham zarba beradi, chunki savollarga javob bera olmaysiz.

Keng tarqalgan xatolar: bitta faylga o'nlab nomlanmagan variantni tiqish; yozuvlarni rasm sifatida eksport qilib, keyin matnni o'zgartira olmaslik; «bo'sh» va «xato» holatlarini umuman chizmaslik; va faylni maxsus (private) holatda qoldirib, havolangiz ishlamasligi.

Amaliyot: loyihangizni 20 daqiqada topshirishga tayyorlang. (1) Nomlanmagan barcha qatlamlarni atang. (2) Ekranlar ustiga raqam va nom yozing. (3) Bo'sh va xato holatlarini qo'shing. (4) Ikki izoh yozib qo'ying. (5) Bitta tekshiruv ro'yxati tuzing va uni keyingi loyihalarda takrorlang.$txt$,
 420, false),
('024a6a6a-136d-4351-aa5a-5d3bb5e414f3','6ab40710-9334-40b6-ab65-4aad8eaca8c3',
 'Portfolio: ishni hikoya qilib ko''rsatish',
 'Ekran emas, qaror ko''rsatiladi: holda hikoyasining to''qqiz bo''limi.',
 2,'text',
 $txt$Portfolioga qarab ish beruvchi yoki komissiya sizning fikrlash usulingizni baholaydi, rasm chiroyini emas. Shuning uchun bitta yaxshi hikoya qilingan loyiha o'n ta ekran tasviridan kuchliroq.

Holda hikoyasi (case study) to'qqiz bo'limga bo'linadi.

1. Nima bu? Bir paragraf: ilova, platforma, sizning rolingiz va vaqt davomiyligi. Rolingizni aniq yozing — «men dizayn qildim» yoki «men tadqiqot va prototip qildim, vizual uslubni boshqa odam belgiladi».

2. Muammo. Kimning nimasi qiyin edi? Buni o'z kuzatuvingizdan yoki suhbatlardan oling. Umumiy «odamlarga vaqt yetishmaydi» emas, aniq: «o'quvchilar imtihon sanalarini bir joyda kuzata olmas edi».

3. Cheklovlar. Nima mumkin emas edi: vaqt, texnologiya, ma'lumot, sizning bilimingiz. Cheklovni yozish — kamchilik emas, professional belgi.

4. Jarayon. Qanday boshladingiz: raqamlar, qoralamalar, tashlab ketgan variantlar. Yarim yo'ldagi qoralamalarni ham qo'ying — ular fikrlashni ko'rsatadi.

5. Qarorlar. Eng muhim bo'lim: nega shu variantni tanladingiz va nima evaziga? «Kartochkalarni ro'yxatdan qatorga o'tkazdim, chunki sinovda odamlar sarlavhani o'qib yetmas edi».

6. Natija. Sinovdan nima o'zgardi, qanday fikrlar keldi. Raqam ixtiro qilmang: «uch sinovda ham qidiruv bo'limi o'tkazib yuborildi, shuning uchun uni yuqoriga ko'tardim» degan gap soxta protsentlardan ishonchli.

7. Nima qildim. Aniq vosita va ko'nikmalar: Figma, avtolayout, komponentlar, prototip, foydalanuvchi sinovi.

8. Xulosalar. Nima o'rgandiz va keyin nimani boshqacha qilgan bo'lardingiz? Bu bo'lim o'sishni ko'rsatadi — boshlang'ich daraja uchun eng kuchli qism.

9. Ko'rgazmalar. Ekranlar, prototipga havola (havola ochiladigan va hammaga ko'rinadigan bo'lsin), qisqa video yoki GIF.

Keng tarqalgan xatolar: faqat «yakuniy chiroyli» ekranlarni qo'yish; mavhum so'zlar («zamonaviy, minimal, foydali» — nima qilinganini aytmaydi); o'z ishingizni boshqa brendga nisbatan «qayta dizayn» deb atash va mualliflikni chalkashtirish; va loyihasiz qolish — kutish o'rniga shu kursdagi ishni asos qiling.

Amaliyot: kurs davomida yasagan ilovangiz uchun to'qqiz bo'limli hikoya rejasini yozing — har bo'limga kamida ikki gap. So'ng bo'limlar tartibi bilan ekranni chizing: sarlavha, muammo qatori, to'rt ta yakuniy ekran va prototipga havola. Bu ish portfoliogizning birinchi to'liq sahifasi bo'ladi.$txt$,
 540, false),
-- ===== Kurs 2: Hujjat madaniyati: CV, motivatsion xat va ariza =====
('41e4bf2d-f3d9-43ad-9b31-2ee1b772f122','29440d3a-8055-4a61-97a4-6be65bc7962e',
 'Hujjat madaniyati: qog''oz sizdan oldin gapiradi',
 'Rasmiy uslub, aniqlik va halollik — uchta asosiy tamoyil.',
 0,'text',
 $txt$OTMga hujjat topshirishdan birinchi ishga kirishgacha hamma bir xil qonun bilan ishlaydi: hujjat sizning o'rningizda gapiradi. Siz u yerda yo'qsiz — tekshiruvchi faqat qog'ozga qaraydi. Shu sababli hujjat madaniyati «qog'oz to'ldirish» emas, o'zingizni aniq va ishonarli ifodalash ko'nikmasi.

Uchta asosiy tamoyil bor.

Birinchi — aniqlik. Rasmiy hujjatda ehtimollik emas, fakt yoziladi: nima qildingiz, qachon, qayerda, qancha davom etdi. «Bir oz shug'ullanganman», «turli ishlar qilganman» kabi gaplar o'quvchiga hech narsa bermaydi va savol tug'diradi. Har bir yozuv bitta savolga javob berishi kerak: «bu odam nimani qila oladi?»

Ikkinchi — halollik. Hujjatda yozilmagan narsani keyinchalik bilib olasiz, yolg'on esa birinchi suhbatda ochiladi. Tajribangiz kam bo'lishi — muammo emas; kam tajribani katta ko'rsatishga urinish — muammo. Kurs davomida siz tajribangizni ixtiro qilishni emas, bor tajribani to'g'ri ko'rsatishni o'rganasiz. Rasmiy talablar (qaysi hujjat kerak, qanday tasdiqlanadi, qanday muddat) har bir joyda farq qilishi mumkin — ularni doim o'sha joyning rasmiy e'lonidan tekshiring, bu kursda umumiy tamoyillar berilgan.

Uchinchi — rasmiy uslub. Bu qattiqqo'llik emas, e'tibor belgisi: siz o'quvchining vaqtini hurmat qilasiz. Oddiy, aniq gaplar; qisqa jumlalar; so'z boyligi uchun emotsional belgilar, og'zaki iboralar va qisqartmalar ishlatilmaydi. Imlo va tinish belgilari — bu ham shu hurmatning qismi: arizada uchta imlo xatosi bor bo'lsa, matn mazmuni yaxshi bo'lsa ham ishonch kamayadi.

Real misol. Ikkita hujjatni solishtiring. Birinchida: «Mas'uliyatli, muloqotchi, kompyuterda yaxshi ishlayman». Ikkinchida: «2024-2025-o'quv yilida sinf gazetasi tahririyatida ishladim, 12 ta maqola tayyorladim, uch sonning dizaynini qilishda qatnashdim». Birinchisi sifatlar ro'yxati — uni hamma yozadi. Ikkinchisi dalil — tekshirish mumkin. O'quvchi ikkinchisini eslab qoladi.

Keng tarqalgan xatolar: bitta hujjatni hamma joyga o'zgartirmasdan yuborish; «rezyumem» va «motivatsion xat»da bir-biriga zid ma'lumot bo'lish; eski, yangilanmagan telefon raqami yoki ishlamaydigan elektron pochta; va hujjatni Word'da yuborib, o'quvchida formatning buzilishi.

Amaliyot: bor hujjatlaringizni bitta papkaga yig'ing (rezyume, iltimosnoma, sertifikatlar, portfolio havolalari). Har bir faylning yoniga oxirgi yangilangan sanani yozing. So'ng har bir hujjatdan bittadan «ehtimol» iborasini toping va uni aniq faktga almashtiring yoki o'chiring.$txt$,
 420, true),
('c9aa308e-a23a-46eb-b19d-d3349047b4eb','29440d3a-8055-4a61-97a4-6be65bc7962e',
 'CV tuzilishi: bo''limlar va to''g''ri tartib',
 'Olti bo''lim, teskari xronologiya va har bir bandning formulasi.',
 1,'text',
 $txt$CV (rezyume) — bu tarjimai hol emas, tanlov. Maqsad — o'quvchi 30 soniyada sizning asosiy kuchli tomoningizni tushunib olsin. Shuning uchun tartib mazmundan ham muhim.

Olti asosiy bo'lim.

1. Kontaktpane. Ism-sharif (katta, aniq), telefon, elektron pochta, yashash joyi (shahar yetarli), kerak bo'lsa portfolio yoki profil havolasi. Pochta manzili rasmiy bo'lsin: ism-familiya asosidagi manzil eng yaxshi variant. «super_boy_98» kabi laqabli manzillar rasmiy hujjatda ishonchni pasaytiradi.

2. Maqsad satri (ixtiyoriy, lekin foydali). Bir-ikki gap: kimsiz va nimani istaysiz. «Bitiruvchi, grafik dizayn yo'nalishida amaliyot o'tishni izlayman» — aniq. «O'zini rivojlantirishga intiluvchan shaxs» — bo'sh.

3. Ta'lim. Eng yangidan boshlab: o'quv yurti, yo'nalish, yillar, agar bo'lsa asosiy fanlar yoki yakuniy ish mavzusi. Hali o'qiyotgan bo'lsangiz «davom etmoqda» deb yozing va taxminiy bitish yilini ko'rsating.

4. Tajriba. Yana teskari xronologiya — oxirgisi birinchi. Har band uchun formula: harakat fe'li + nima qildingiz + qancha/yakuniy natija. «Tarjima qildim» emas, «Maktab sayti uchun 15 ta materialni o'zbek tilidan ingliz tiliga tarjimadi». Tajriba faqat ish emas: amaliyot, ko'ngillilik, buyurtma, loyiha.

5. Ko'nikmalar va tillar. Asboblar (masalan, Figma, Word, Google Docs, jadval dasturlari), til darajalari — o'zingiz baholagan darajani aniq so'z bilan: «o'qishda erkin, yozishda boshlang'ich». Reyting barchalari (yulduzchalar bilan «80% Photoshop») — o'lchovsiz ko'rsatkich, tashlang.

6. Qo'shimcha. Sertifikatlar, olimpiadalar, ko'ngillilik, nashrlar, havolalar. Keraksizi — qisqartmalar, tug'ilgan sana, oila holati (talab qilinmagan joyda yozmang).

Hajm: boshlang'ich daraja uchun bir sahifa eng yaxshi shart, ikkidan oshmasin.

Keng tarqalgan xatolar: boshqa odamdan nusxa olib, ismni o'zgartirib qo'yish; «tavsiyatnomalar so'rov bo'yicha beriladi» kabi keraksiz qator; sarlavhasiz, uzun paragraflar; juda kichik yoki bezakli shrift; va mansab yoki tashkilot nomini noto'g'ri yozish.

Amaliyot: qog'ozga yoki Google Docs'da olti bo'limli bo'sh shablon tuzing va har biriga shu paygacha bilgan ma'lumotlaringizni joylashtiring. Keyin tajriba bo'limidagi har bir bandni yuqoridagi formula bilan qayta yozing — kamida uchta.$txt$,
 540, false),
('f078dda0-f2ae-462f-b5d0-a12e85ee10f2','29440d3a-8055-4a61-97a4-6be65bc7962e',
 'Tajriba kam bo''lsa: nimani dalil qilib ko''rsatish mumkin?',
 'Maktab, ko''ngillilik va shaxsiy loyihalarni CV tiliga o''girish.',
 2,'text',
 $txt$«Menda tajriba yo'q» — bu kursdagi eng ko'p eshitiladigan gap. Amalda tajribangiz bor, faqat uni CV tiliga o'gira olmaysiz. Ish beruvchi yoki komissiya «lavozim» izlamaydi — ular isbot izlaydi: bu odam va'da qilingan ishni bajara oladimi?

Dalil bo'ladigan narsalar ro'yxati: maktabdagi mas'uliyat (sinf o'quv ishlari, kengash, tadbir tashkil qilish), guruh loyihalari, fan olimpiadalariga tayyorgarlik, onlayn kurslar va ularning yakuniy topshiriqlari, ko'ngillilik, oilaviy yordam (do'konda hisob-kitob, ukalar bilan mashg'ulot — ehtiyotkor va vazifa sifatida yozilsa), kichik buyurtmalar (grafika, tarjima, video montaj), shaxsiy loyihalar (blog, jadval, kichik dastur, foto albom).

O'girish formulasi — harakat + kontekt + natija. Qiyin qismi kontekt: «nima qilganingiz»ni «qancha vaqt/qancha kishiga/qanday murakkablikda» bilan to'ldirish. Real misol: «Sinfdan tashqari ish qilmadim» o'rniga — «2025-2026-o'quv yilida sinf tadbirlari uchun to'rtta video tayyorladim (montaj: bepul dasturlar), ular maktab sahifasida joylandi». Birinchi gapda hech narsa yo'q, ikkinchida asbob, hajm va natija bor.

Ikkinchi usul — o'lchash. Raqam ixtiro qilish mumkin emas, lekin o'lchash mumkin: nechta maqola, nechta soat, nechta odam, nechta hafta, nechta slayd. Agar aniq bilmasangiz, «taxminan» deb yozing yoki raqamsiz qoldiring. «Ko'p ishladim»dan «haftada uch marta, olti oy davomida» kuchliroq.

Uchinchi usul — o'tkazish qobiliyatlarni ko'rsatish. Har bir band dizayn, matn yozish, hisob-kitob bilan bog'liq bo'lishi shart emas. Murosaat, muddatga rioya qilish, jamoada ishlash, chalkash narsani tushuntirish — bularning hammasi ishda kerak. Faqat ularni ham dalil bilan bering: «jamoat ishida 20 kishilik ro'yxatni yuritdim» kabi.

Keng tarqalgan xatolar: «tajribam yo'q» deb bo'limni butunlay o'chirib tashlash; maktabda «qisqa yordam»ni «amaliyot o'tdim» deb yozish; sertifikat ro'yxatini asosiy qismga qo'yib, nimani o'rganganini aytmasslik; va hamma narsani «mas'uliyatli, mehnatsevar, jamoatchi» sifatlariga yig'ish — bu so'zlarni hamma yozadi, hech kim ishonmaydi.

Agar biror narsa haqiqatan bo'lmasa — qoldiring. Kursning maqsadi borini to'g'ri ko'rsatish, yo'qni qo'shish emas.

Amaliyot: o'tgan ikki yilingizda qilgan besh ta ishingizni yozing (tadbir, loyiha, kurs, yordam, buyurtma). Har birini formula bilan CV bandiga aylantiring: harakat fe'li bilan boshlang, kontekt qo'shing, natijani raqam yoki aniq yakun bilan tugating. So'ng iltimos qiling: bir tanishingiz o'qib, qaysi band «ishonarli», qaysi «bo'sh» ekanini aytsin.$txt$,
 480, false),
('44231fa5-cff3-4f97-990c-6e788d99cfc7','29440d3a-8055-4a61-97a4-6be65bc7962e',
 'CV dagi eng keng tarqalgan xatolar',
 'O''quvchini birinchi qatorda to''xtatadigan o''nta sabab ular tuzatish.',
 3,'text',
 $txt$CV tekshirish odatda tez bo'ladi. Shuning uchun xatolar ham tez ko'rinadi. Quyidagi o'nta sabab — eng ko'p uchraydiganlari; ularni tekshiruv ro'yxati sifatida ishlating.

1. Nom va aloqa xatosi. Ismni noto'g'ri yozish, ishlamaydigan telefon yoki pochta. Eng og'ir xato: javob bera olmaslik. Ikki marta tekshiring.

2. Har joyga bir xil CV. Talab ro'yxatida «grafik dizayn» so'ralayotgan bo'lsa va CVvingizda birinchi bo'lim «matematika olimpiadalari» bo'lsa — o'quvchiga mos kelmaysiz. Moslashtirish yolg'on emas, tartibni o'zgartirish.

3. Keraksiz ma'lumot. Tug'ilgan sana, oila holati, maktab raqami, hobi ro'yxati — talab qilinmasa yozmang. Har qator joy egallaydi.

4. Uzun paragraflar. Matn devori o'qilmaydi. Har bir band bir-ikki qator, nuqtalar bilan.

5. Bo'sh sifatlar. «Mas'uliyatli, muloqotchi, tez o'rganuvchan» — dalilsiz gap. Bitta fakt yuzta sifatdan kuchli.

6. Ko'nikmalar reytingi. «Photoshop 90%», «Excel yulduzchali» — o'lchovsiz va ishonchsiz. Darajani so'z bilan yozing: «boshlang'ich / o'rta / erkin», va qayerda ishlatganingizni qo'shib qo'ying.

7. Imlo va punktuatsiya. «Tajriba», «malumot», «kasb» kabi so'zlarda imlo xatolari, qator oxirida nuqtasiz aralash uslub. Imlo tekshiruvi biror vosita bilan, so'ng ovoz chiqarib o'qish — eng samarali usul.

8. Formatning buzilishi. Word'da yuborilgan fayl boshqa kompyuterda siljiydi; ibrani ichidagi murakkab jadvallar matnni aralashtiradi; nodir shrift o'rniga oddiy, keng tarqalgan shrift ishlatiladi va yakuniy nusxa PDF ko'rinishida saqlanadi.

9. Fayl nomi. «CV1.pdf», «yangisi2.pdf», «hujjat.docx» o'rniga: «Familiya_Ism_CV_2026.pdf». Bu mayda narsa emas — bu sizning boshqa hujjatlari orasida topilishingiz.

10. Noto'g'ri hajm. Bir sahifaga sig'maydigan yoki yarim sahifalik CV. Bir sahifa — eng yaxshi shart; sig'masa, keraksiz bo'limni qisqartiring, shrift kichraytirmang.

Yana bittasi — halollik: «bilmayman» deyiladigan narsani «bilaman» deb yozish, bir oylik ishni «ikki yillik tajriba» ko'rsatish. Bitta suhbatda bu ochiladi va butun hujjatga shubha bilan qaraladi.

Amaliyot: o'z CVingizni shu o'nta band bo'yicha belgilang: har birida «bor» yoki «yo'q». Kamida beshta «bor»ni tuzating. So'ng faylni PDF'ga o'tkazib, telefon ekranida ochib ko'ring — mobil o'qishda nimasi qiyin bo'lsa, shuni o'zgartiring.$txt$,
 480, false),
-- ===== Kurs 2, 2-modul: Motivatsion xat va portfolio =====
('4912fc69-1b8d-4bd2-951f-ef095fd7bbe5','1d4f9dfd-f299-4494-b788-ae72a9848fb0',
 'Motivatsion xatning manti''g''i',
 'To''rt paragraf: kimman, nega bu joy, nega men, keyin nima.',
 0,'text',
 $txt$Motivatsion xat — CVning takrori emas. CV «nima qildingiz»ni yozadi, xat esa «nega aynan shu joy va nima uchun siz»ni tushuntiradi. Yaxshi xat qisqa: bir sahifa, to'rt-olti paragraf, oddiy gaplar.

Boshlanishi. Yuqorida kimga yozayotganingiz: mansab, bo'lim, tashkilot. Mumkin bo'lsa ism bilan murosaat qiling — «Hurmatli [ism familiya]» eng yaxshisi; ismni topa olmasangiz «Hurmatli qabul komissiyasi» yoki «Hurmatli jamoa». Murosaatdagi xato (boshqa tashkilot nomi qolib ketish) xatni butunlay ishdan chiqaradi.

1-paragraf: kimman va nimga ariza qilyapsiz. Bir-ikki gap: «Men maktab bitiruvchisiman, dizayn yo'nalishiga hujjat topshiryapman» — aniq va vaqt tejaydi. Uzun tarjimai holdan boshlash shart emas.

2-paragraf: nega bu joy. Bu — xatning eng muhim va eng zaif yoziladigan qismi. «Sizning tashkilotingiz nufuzli va rivojlanib bormoqda» — bu maqtov, ma'lumot emas. O'rniga u yerda sizni qiziqtirgan aniq narsani yozing: yo'nalish, o'qitish usuli, loyiha, muhit. Buni bilish uchun e'lonni, ochiq materiallarni o'qing, imkoni bo'lsa u yerda o'qigan yoki ishlagan odam bilan gaplashing. Real misol: «Sizning dasturingizda loyihaviy ish asosiy qism ekan — men maktabda to'rtta guruh loyihasini boshqarganman, shu usulda o'rganish menga mos».

3-paragraf: nega siz. Ikki-uch dalil — CV bandlarining izohi. Har bir dalil so'ralayotgan talabga javob berishi kerak: grafik asboblar, muddatga rioya qilish, jamoada ishlash. Dalilni voqea bilan tasdiqlang.

4-paragraf: xulosa va keyingi qadam. Bir gap: tayyorgarligingiz, suhbatga roziligingiz va rahmat.

Ohang: hurmatli, lekin yaltiroq emas; oddiy, lekin rasmiy. «Juda katta ishtiyoq bilan o'tinaman» kabi ifodalar vaziyatni buzadi.

Keng tarqalgan xatolar: internetdan olingan tayyor matnni o'zgartirmasdan yuborish (boshqa shahar yoki yo'nalish nomi qolib ketadi); CVni paragraflar bilan qayta hikoya qilish; shikoyat yozish («menda sharoit bo'lmadi») — xat shikoyat joyi emas; haddan tashqari uzun xat; va imzo, sana, aloqa ma'lumotini unutish.

Amaliyot: haqiqiy bitta manzil tanlang (o'quv yurti, kurs, loyiha yoki ish joyi). Uning e'lonidan uchta talab yozib oling. Keyin to'rt paragrafli xat yozing: birinchi paragrafda kimligingiz, ikkinchida nega u joy, uchinchida uch dalil, to'rtinchida xulosa. Uzun chiqsa, qisqartiring — maqsad bir sahifa.$txt$,
 540, false),
('bd1380c6-a792-4a3a-8aea-606addb3681f','1d4f9dfd-f299-4494-b788-ae72a9848fb0',
 'Xatni moslash: qolip xatosi va izchillik',
 'Har ariza uchun almashtiriladigan besh joy va ularni tekshirish tartibi.',
 1,'text',
 $txt$Bitta xatni yigirmata joyga yuborish — vaqt tejash emas, natijani yo'q qilish. Xatning maqsadi — «bu odam bizni tanlab o'qigan» degan hisni berish. Umumiy matn esa hech kimni tanlamaydi.

Moslashning tartibi bor. Avval o'qing: e'lon, yo'nalish tavsifi, talablar ro'yxati. Uch-to'rtta asosiy talabni qog'ozga yozing. Keyin har bir talabga o'zingizning javobingizni toping. Ana shu javoblar xatning uchinchi paragrafini tashkil qiladi — qolgan qismi deyarli o'zgarmaydi. Shu usul bilan ikkinchi xatni tayyorlash ancha tezlashadi.

Nimani almashtirish kerak: (1) murosaat va tashkilot nomi; (2) ariza qilinayotgan yo'nalish yoki lavozim nomi; (3) «nega bu joy» paragrafidagi asosiy sabab; (4) talablarga mos tanlangan ikki-uch dalil; (5) CV sarlavhasi va fayl nomi. Shu bilan birga izchillikni saqlang: xatda aytilgan gap CVda ham topilishi kerak. Xatda portfoliodan so'z bolsa, unda ochiladigan havola bo'lishi shart.

Tilni moslash ham ishlaydi. Agar e'londa «jamoaviy loyiha», «mas'uliyat», «mijoz bilan aloqa» deb yozilgan bo'lsa va xatingizda shu atamalar uchrasa, o'quvchi o'z so'zlarini eshitadi. Bu ixtiro emas — e'lonni o'qiganlik belgisi.

Ikkinchi muhim narsa — o'z ovozini saqlash. Tayyor iboralar («hozirgi raqobatli muhitda…») darrov taniladi. O'zingizning aniq, sodda gapingiz kuchliroq. Halollik ham shu yerda: tajribangizni oshirib ko'rsatmang, bilmagan narsani «bilaman» deb yozmang. Bor gapni aytish — «bu yo'nalishda endi boshlayapman, shuning uchun amaliy ishlashga tayyorman» — mubolag'adan ishonchliroq.

Real misol. Ikki xatning boshlanishi. Birinchisi: «Hurmatli komissiya, sizning nufuzli o'quv yurtuingizga hujjat topshirishdan sharaf qilaman». Ikkinchisi: «Hurmatli komissiya, sizning dizayn yo'nalishingizga hujjat topshiryapman. Maktabda to'rt guruh loyihasini yuritdim va Figma'da ikkita mobil ilova ekranini yasab ko'rdim — amaliy yo'nalishda davom etmoqchiman». Ikkinchisida fakt, asbob va maqsad bor.

Keng tarqalgan xatolar: tashkilot nomini aralashtirib yuborish (eng ko'p uchraydigan va eng qimmat xato); talablardan bittasiga ham javob bermaslik; xatni telefon ekranida tekshirmaslik; va yuborib, keyin nima bo'lganini kuzatmaslik.

Amaliyot: oldingi darsda yozgan xatingizni ikkinchi, butunlay boshqacha manzilga moslang. Ikkala versiyani yonma-yon qo'ying va besh bandni belgilang: qaysi joylar farq qildi? Farq bo'lmasa — xat hali umumiy, qayta yozish kerak.$txt$,
 480, false),
('33794bcb-37a9-4433-a4d1-4d8a8b34ec02','1d4f9dfd-f299-4494-b788-ae72a9848fb0',
 'Portfolio havolasi: ishni ko''rsatish',
 'Nima namoyish qilinadi, qayerda saqlanadi, havola qanday tekshiriladi.',
 2,'text',
 $txt$Ko'p holatda «qila olaman» degan gapni hujjat emas, ish ko'rsatadi. Portfolio — qilgan ishlaringizning tartibli to'plami. Uni yig'ish bir kunda emas, odat bilan bo'ladi.

Nima portfolio bo'ladi? Dizayn uchun — ekranlar, plakatlar, logotip variantlari, maktab gazetasi sahifalari. Matn yo'nalishi uchun — maqolalar, insholar, tarjimalar, taqrizlar. Texnika uchun — kod fayllari, kichik dasturlar va ularning qisqa tavsifi. Boshqa sohalar uchun — fotolar, video, taqdimot slaydlari, hisobotlar, tadbirlar suratlari. Maktab loyihasi ham, ko'ngillilikda tayyorlangan narsa ham portfolio bo'ladi.

Qayerda saqlash? Uch oddiy yo'l. Birinchisi: bulut papkasi (masalan, Google Docs yoki boshqa saqlash xizmati) — ichida har bir ish uchun fayl va qisqa tavsif. Ikkinchisi: sayt yoki sahifa yaratuvchi xizmatlar (pullik versiyasi bo'lishi mumkin, boshlash uchun bepul doira yetadi). Uchinchisi: bitta PDF — eng ishonchli, chunki internet bo'lmasa ham ochiladi. Murakkab platformani kutmang: ishlaydigan oddiy narsa, chiroyi bo'lsa-yu ishlamaydigan narsadan yaxshi.

Tuzilish. Har bir ish uchun uch gap kifoya: bu nima, sizning rolingiz nimadan iborat edi, qaysi vosita bilan qilindi. Portfolio uch-to'rtta eng yaxshi ishdan iborat bo'lsa yetarli — qirqta fayllik aralash papka emas. Keraksiz va eskirgan ishni chiqarib tashlang.

Havolani tekshirish — alohida qadam. O'zingizning havolangizni boshqa qurilmadan, tizimga kirmagan holatda ochib ko'ring: «faqat men ko'radigan» papka — eng ko'p uchraydigan muammo. Ruxsatsiz o'qib bo'lmaydigan havola — havola emas.

Fayllarni nomlash: «Familiya_Ism_Portfolio_2026.pdf» kabi, ichida esa «01_Kitob_royxati_ilovasi.pdf» shaklida tartibli nomlar. Bir fayl hajmini katta qilmang: rasm ko'p bo'lsa, siqilgan format yoki ikki-uch faylga bo'lish yaxshiroq.

Keng tarqalgan xatolar: faqat yakuniy chiroyli rasm, jarayon yo'q; boshqa odam ishini o'zi qilgan deb ko'rsatish; havolani maxfiy qoldirish; butun portfoliorni faqat ijtimoiy tarmoq sahifasiga tiqish (u ko'rinmay qolishi yoki o'zgarishi mumkin); va hujjatda tavsifsiz havola qoldirish.

Amaliyot: hozirgi eng yaxshi uch ishingizni bitta papkaga yig'ing, har biriga uch gapli tavsif yozing, bitta PDF hosil qiling va havolani telefon brauzerida, tizimga kirmagan holda ochib tekshiring. So'ng uni CVning aloqa paneliga qo'shing.$txt$,
 480, false),
('3e1c120c-07fd-4263-9188-be79a42dc48f','1d4f9dfd-f299-4494-b788-ae72a9848fb0',
 'Hujjat nomlanishi va elektron pochta madaniyati',
 'Fayl nomi, format, mavzu satri va yuborish maktubi qanday bo''ladi.',
 3,'text',
 $txt$Hujjatni yuborish — ham tartib, ham muloqot masalasi. Qabul qiluvchi kuniga yuzlab fayllar orasidan siznikini topishi kerak. Shu sababli nom, format va bir necha qatorli maktub muhim.

Fayl nomlash tartibi: Familiya_Ism_Hujjat_Yil. Masalan: «Karimova_Dilnoza_CV_2026.pdf», «Karimova_Dilnoza_MotivatsionXat_2026.pdf», «Karimova_Dilnoza_Portfolio.pdf». Bo'sh joy, maxsus belgilar va «yangi(2)» kabi qo'shimchalar chalg'itadi. Bitta tartib butun hujjatlaringizda bo'lsin.

Format. Yakuniy nusxa — PDF. Tahrirlash uchun Word (.docx) so'ralsa yuboring, lekin asosiy namoyish PDF bo'lsin: u har qanday qurilmada bir xil ko'rinadi. Kamera bilan olingan rasm o'rniga to'g'ridan-to'g'ri eksport qilingan fayl yuboring — matn tanlanadi, o'qiladi va hajmi kichik bo'ladi. Rasmiy tasdiqlanadigan hujjatlar qanday topshirilishi (nusxa, tasdiq, original) har bir joyda farq qiladi — buni o'sha joyning shartnomasidan tekshiring.

Elektron pochta. Mavzu satri aniq bo'lsin: yo'nalish yoki lavozim nomi va familiya — «Motivatsion xat — grafik dizayn — Karimova D.». Bo'sh mavzu faylingizning ko'rinmay qolishiga olib kelishi mumkin.

Maktubning o'zi. Faylni ilova qilib, tanasini bo'sh qoldirmang. To'rt qatorli rasmiy maktub yozing: murosaat; nima yuborayotganingiz; siz haqingizda bir gap; ilovalar ro'yxati va rahmat. So'ng ism, familiya, telefon.

Muloqot madaniyati: yuborishdan oldin manzilni ikki marta tekshiring; «hammasiga javob» tugmasi bilan begona odamlarga xabar yubormang; so'ralmagan fayllarni qo'shimcha qilib yubormang; javob muddatini hurmat qiling. Agar uzoq javob bo'lmasa, bir marta, ixcham eslatma yuborish mumkin — har kuni takrorlamang.

Keng tarqalgan xatolar: fayl hajmining juda katta bo'lishi; qiyshiq, o'qilmaydigan skan; so'ralgan formatdan boshqasini yuborish; «Salom, CV qo'shimcha» kabi rasmiy bo'lmagan qisqa maktub; imzo va telefon raqami yo'qligi; va jo'natishdan oldin ilovani qo'shmay qolish.

Amaliyot: beshta faylingizni yuqoridagi tartib bilan qayta nomlang va hammasini PDF ko'rinishiga o'tkazing. So'ng to'rt qatorli yuborish maktubini yozing va o'zingizga sinov uchun jo'natib, telefon ekranidan ochib ko'ring: nomlar, format va maktub to'g'rimi? So'ng shu maktubni shablon sifatida saqlab qo'ying.$txt$,
 420, false),
-- ===== Kurs 2, 3-modul: Ariza, tekshiruv va birinchi qadam =====
('7a838490-1a16-4c56-bfb9-2fbfcc3a55f9','3d74e7ae-82ac-4f3d-b047-728ac00bfc49',
 'Ariza maydonlari bilan ishlash: umumiy tamoyillar',
 'Maydonni o''qish, javoblar bankini tuzish va izchillikni saqlash.',
 0,'text',
 $txt$Onlayn ariza — bu CVning boshqa ko'rinishi emas, alohida hujjat. Ko'p odam uni shoshilib, maydonlarni o'qimasdan to'ldiradi va aynan shu joyda xatoga yo'l qo'yadi.

Birinchi qoida: avval hammasini o'qing. Barcha maydonlarni ko'rib chiqing, keyin to'ldira boshlang. Ba'zi arizalarda oxirgi bosqichda eng muhim savol bo'ladi — masalan, majburiy hujjat yoki rozilik. Ko'pincha saqlash (draft) imkoniyati ham bor: bir bo'limni to'ldirib, keyin davom ettirish mumkin. Bitta o'tirishda tugatishga shoshmang.

Ikkinchi qoida: javoblar banki. Alohida hujjat tuzing va unda o'n-ikki qayta ishlatiladigan blok yozing: o'zingiz haqingizda uch gap; ta'lim ma'lumotlari (nom, yo'nalish, yillar, hozirgi holat); aloqa ma'lumotlari; uchta kuchli tomon — har biri voqea bilan; bitta qiyin vaziyat va undan chiqish yo'li; nega shu yo'nalish; nimani o'rganishni istaysiz; bo'sh vaqtdagi mashg'ulot. Har bir arizda shu bloklarni maydonga moslab qisqartirasiz. Bu ham tezlashtiradi, ham izchillikni saqlaydi.

Uchinchi qoida: izchillik. Ariza ma'lumotlari CV bilan bir xil bo'lishi kerak: sanalar, nomlar, telefon, til darajasi. Bir joyda «bitiruvchi 2026», ikkinchi joyda «2025» deb yozilsa — bu texnik xato emas, ishonch masalasi.

Maydon turlari bilan ishlash. Sanalar: formatni e'tibor bilan o'qing (yil-oy-kun yoki kun-oy-yil — chalkashlik ko'p uchraydi). Ro'yxatdan tanlanadigan maydonlar: variantlarni to'liq o'qib chiqing, «boshqa» varianti bo'lsa va sizga mos kelmasa, majburan mosini tanlamang. Belgi soni cheklangan maydonlar: avval qog'ozda qisqartiring, keyin joylashtiring — shoshilib yozilgan matn kesilib qoladi. «Majburiy emas» belgisi bo'lsa, qoldirish ham javobdir.

Halollik. Bilmaganingizni «bilmayman» deb belgilang yoki bo'sh qoldiring; shartlarni o'qimagan bo'lsangiz «o'qidim» deb belgilamang; biror maydon holatingizga mos kelmasa, rasmiy manzildan so'rang. Bu kursda aniq idoralar, to'lovlar yoki qabul qoidalari yozilmagan — ular o'zgaradi va har bir hujjatda farq qiladi, shuning uchun konkret talabni o'sha arizaning o'zidan va rasmiy e'londan oling.

Keng tarqalgan xatolar: boshqa arizadan nusxa olib, ism yoki sanani qoldirib ketish; elektron pochtani noto'g'ri yozish (bitta harf xatosi javobni ko'rsatmaydi); majburiy hujjatni yuklamaslik; «qayerdan bildingiz» kabi maydonni chetlab o'tish; va yuborgach nusxasini saqlamaslik.

Amaliyot: javoblar bankini yarating — yuqoridagi bloklarning kamida yettitasini yozing. So'ng haqiqiy bitta arizani toping (o'quv yurti, kurs yoki amaliyot) va to'liq o'qib chiqing: nechta maydon bor, qaysilari majburiy, qaysi birida savol qoldi? Hozir yubormang — faqat tahlil qiling va nusxasini saqlang.$txt$,
 540, false),
('2fec6fb5-7bee-4701-b737-aa2fcdb1a08a','3d74e7ae-82ac-4f3d-b047-728ac00bfc49',
 'Yuborishdan oldingi tekshiruv ro''yxati',
 'Imlo, havola, fayl, muddat — o''n ikki qatorli nazorat.',
 1,'text',
 $txt$Yaxshi hujjat yozishdan ko'ra, uni tekshirish ko'proq vaqt oladi. Chunki o'z xatoni o'zingiz ko'rmaysiz: miya o'qishni emas, taxmin qilishni yaxshi ko'radi. Shuning uchun tekshiruv — ro'yxat bilan, tartib bilan qilinishi kerak.

Qanday tekshirish kerak. Birinchi usul — ovoz chiqarib o'qish. Ko'z bilan o'qiganda «to'g'ri» ko'ringan gap, ovoz bilan o'qiganda og'ir, uzun yoki uzilgan bo'lib chiqadi. Ikkinchi usul — orqaga qarab tekshirish: oxirgi paragrafdan boshlab, gapma-gap o'qing. Bu usul imlo xatolarini ko'rsatadi, chunki e'tibor mazmunda emas, so'zda qoladi. Uchinchi usul — boshqa ko'z: bir tanishingizga bering va «nimani tushunmadingiz?» deb so'rang. To'rtinchi usul — format: faylni telefon ekranida ochib ko'ring va chop etilgandek qanday turishini tekshiring.

Tekshiruv ro'yxati. Yuborishdan oldin har bir bandga belgi qo'ying:

1) Ism familiya hujjatning hamma sahifasida to'g'ri yozilganmi?
2) Telefon va elektron pochta ikki marta tekshirildimi?
3) Sana va yillar izchilmi (CV, xat, ariza bir xil)?
4) So'ralayotgan talablarning kamida uchtaga javob bormi?
5) Bo'sh sifatlar o'rniga faktlar bormi?
6) Imlo tekshiruvi o'tdimi va matn ovoz bilan o'qildimi?
7) Fayllar PDF ko'rinishidami va to'g'ri nomlanganmi?
8) Portfolio havolasi tizimga kirmagan holatda ochiladimi?
9) Mavzu satri va murosaat to'g'rimi (tashkilot nomi)?
10) Ilovalar ro'yxati maktubda sanab o'tildimi va haqiqatan biriktirilganmi?
11) Muddat qachon tugaydi va yetarli vaqt bormi?
12) Yuborilgan nusxa papkada saqlab qolindimi (keyingi suhbat uchun)?

Keng tarqalgan xatolar: so'nggi tahrirdan keyin o'qimaslik; hamma narsani bir kechada, charchagan holda qilish; «bitta-ikki imlo xatosi muhim emas» deb o'ylash (ayniqas birinchi sahifada — u e'tiborsizlik sifatida o'qiladi); va muddatdan bir soat oldin boshlash — texnik muammo bo'lsa, tuzatish vaqti qolmaydi.

Muddat haqida oddiy qoida: belgilangan kundan bir necha kun oldin yuboring. Javob kelmasa — sabr bilan, bir marta eslatib so'rang.

Amaliyot: bu ro'yxatni o'z hujjatingizga qo'llang va har bandga «ha/yo'q» deb yozing. Kamida uch band «yo'q» bo'ladi — ularni tuzating. So'ng tuzatilgan versiyani bir tanishingizga bering va faqat bitta savol bering: «bu hujjatdan kim haqida qanday tasavur paydo bo'ldi?» Javobni yozib qo'ying — bu sizning keyingi tahriringiz.$txt$,
 420, false),
('971a19e1-99f7-4c52-a8f6-9575b5c0358a','3d74e7ae-82ac-4f3d-b047-728ac00bfc49',
 'Birinchi qadam: suhbatga tayyorgarlik va kuzatuv',
 'O''z hujjatingizni bilish, besh hikoya, savollar va shartnomaga e''tibor.',
 2,'text',
 $txt$Hujjat qabul qilindi — endi suhbat. Bu bosqichda ko'pchilik o'zi haqida gapirishdan qo'rqadi, holbuki tayyorgarlik suhbatni oddiy ishga aylantiradi.

Birinchi qadam — o'zingizning hujjatingizni bilish. CVda yozilgan har bir banddan savol kelishi mumkin. Har birini ochib bering: nima qilgansiz, kim bilan, qancha vaqt, qanday natija, nima o'rgandiz. O'zingiz yozgan gapga javob bera olmaslik — yozilmaganidan ham yomon.

Ikkinchi qadam — besh hikoya. Tayyorlangan qisqa voqealar (har biri bir necha gap): eng yaxshi natija; biror narsa buzilgan vaziyat va uni tuzatish; guruhda kelishmovchilik; narsani noldan o'rganish; muddat yetishmagan holat. Har bir hikoya struktura bilan aytilsa tushunarli bo'ladi: vaziyat nima edi → sizning vazifangiz → nima qildingiz → natija. Bu usul o'zingizni maqtamasdan, fakt bilan gapirishga o'rgatadi.

Uchinchi qadam — savollaringiz bo'lsin. «Bu ishda kun qanday o'tadi?», «Natija qanday baholanadi?», «Kim bilan ishlashim kerak?», «Birinchi oyda nimani bajarish kutiladi?» — bunday savollar qiziqishni ko'rsatadi. Qiyin savollarga ham tayyorgarlik: zaif tomoningiz, tajribasizlik. Tajribasizlikni yashirmang, o'rniga nimani qanday qoplashni ayting.

Maosh haqida gap. Aniq raqam ixtiro qilish yoki eshitilgan narxni takrorlash — xavfli. Umumiy tartib: to'lov tizimi qanday (oylik, soatlik, loyiha bo'yicha), qanday qismlardan iborat (asosiy qism, qo'shimchalar) va qanday o'zgarishi mumkinligini so'rash. Aniq shartlarni og'zaki emas, yozma hujjatda tekshirish maqsadga muvofiq.

Shartnomani o'qish. Imzolashdan oldin kamida ikki marta o'qing: vazifangiz, ish vaqti, muddat (sinov muddati), to'lov tartibi, tanaffus va ta'til, shartlarni bekor qilish tartibi, shaxsiy ma'lumotlar va majburiyatlar. Tushunmagan band bo'lsa — so'rang. So'rash zaiflik belgisi emas, mas'uliyat belgisi. Kerak bo'lsa, hujjatni o'qib chiqishga vaqt so'rang.

Birinchi oy. Kelishilgan maqsadlarni yozib boring, nima o'rganayotganingizni qayd qiling, natijalarni sanalar bilan saqlang — keyingi CV aynan shu yozuvlardan tayyorlanadi. Fikr so'rash odatga aylansin.

Keng tarqalgan xatolar: hujjatda yozilmagan narsani suhbatda da'vo qilish; savol bermaslik; shartnomani o'qimaslik; va rad javobi olgach sababini so'ramaslik — bitta ixcham so'rov keyingi arizangizni yaxshilaydi.

Amaliyot: besh hikoyangizni yozing (har biri uch-to'rt gap, yuqoridagi struktura bilan). Suhbatda beradigan uchta savolingizni tayyorlang. So'ng 30 kunlik reja yozing: birinchi oyda nimani o'rganib, nimani bajarib ko'rsatmoqchisiz? Bu uch hujjat keyingi har qanday ariza uchun ham asos bo'ladi.$txt$,
 420, false);

-- Nashr holati: bu kurslar platformaning bepul kutubxonasi sifatida ochiladi.
UPDATE courses SET is_platform = true WHERE id IN (
  'f1e9998a-7166-4b2b-8453-cdb336a399eb','aee30d72-5251-4ddc-a7ad-0778547d6f72'
);

COMMIT;
