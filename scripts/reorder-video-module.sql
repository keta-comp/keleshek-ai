-- Live DB delta: «Dasturlash: birinchi qadamlar» kursida «Video darslar (YouTube)»
-- moduli birinchi o'rinni oladi — kurs video kirish darsidan boshlanadi.
BEGIN;

UPDATE course_modules SET order_index = CASE id
  WHEN '8250646a-5755-4a81-a216-1ac58880ebef' THEN 0  -- Video darslar (YouTube)
  WHEN '7c7c06fb-5779-4500-ae01-30f53db488a3' THEN 1  -- Dasturlash bilan tanishuv
  WHEN '1752f089-6b66-46b8-afef-a62745c14041' THEN 2  -- Birinchi kodingiz
  WHEN '14e99810-e594-49c0-a7f4-8dc77f50a71e' THEN 3  -- Yo'nalish tanlash va reja
END
WHERE course_id = 'e24fa831-09b5-4705-a2d4-69eaf425085f';

SELECT id, title, order_index FROM course_modules
WHERE course_id = 'e24fa831-09b5-4705-a2d4-69eaf425085f'
ORDER BY order_index;

COMMIT;
