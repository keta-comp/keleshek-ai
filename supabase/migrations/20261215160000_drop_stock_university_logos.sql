-- Universitet logotiplaridagi stock rasmni yo'qotish.
--
-- Dastlabki statik seedda 18 ta muassasa «logo» maydoniga bir xil
-- pexels.com stock fotosini yozgan. Frontend (`realPhoto()` —
-- src/lib/universitySource.ts) bunday URL'larni allaqachon chiqarmaydi,
-- lekin ma'lumot bazasida turibdi: hech qanday muassasaga aloqador
-- bo'lmagan rasm — ma'lumot emas, shuning uchun NULL qo'yiladi.
--
-- Card UI'si logotipsiz holatni allaqachon nomdan bosh harflar bilan
-- yopadi, shuning uchun ko'rinish o'zgarmaydi.

BEGIN;

UPDATE public.universities
   SET logo = NULL,
       updated_at = now()
 WHERE logo ~* '(pexels|unsplash|freepik|shutterstock|gettyimages|123rf)\.com';

COMMIT;
