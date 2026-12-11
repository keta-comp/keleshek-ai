-- Live DB delta: «Dasturlash: birinchi qadamlar» kursiga Video darslar moduli.
-- Faqat qo'shish — mavjud kurs/modul/darslar DELETE qilinmaydi (enrollmentlar saqlanadi).
-- Havolalar oEmbed bilan tekshirilgan; davomiyliklar YouTube sahifasidan olingan.
BEGIN;

DELETE FROM lessons WHERE id IN (
  'e84a1923-9542-4ff9-bce6-b6550067186f','61954155-1f15-49c2-8e2b-cabeb4aa944f',
  '84f3075d-714c-44a1-8ba9-5b6c40df5f1e','fbb1211e-82c9-48b7-bd41-57e9b19599dd',
  '66187adf-4c6a-4a1c-a705-05162c9921bf'
);
DELETE FROM course_modules WHERE id IN ('8250646a-5755-4a81-a216-1ac58880ebef');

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
