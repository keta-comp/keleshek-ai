/*
# Ro'yxat guruh kodi (cohort_group)

## Nima uchun
`import_batch` faqat PARTIYANI bildiradi («guruh-2026-12»). Bir sinf ro'yxati esa
bir nechta guruhdan iborat («1-25», «3-26», …). Guruh kodi `grade`ga yozilmaydi:
`formatGrade()` uni «1-sinf» deb ko'rsatardi, holbuki bu texnikum bosqichi +
ro'yxat raqami. Shuning uchun alohida ustun kerak — aks holda ro'yxat ma'lumoti
faqat desktopdagi CSV'da qoladi va biriktiruvdan keyin (import akkaunti
o'chirilganda) bazada iz ham qolmaydi.

## Yangi ustun

| Ustun        | Type | Izoh                                                          |
|--------------|------|---------------------------------------------------------------|
| cohort_group | text | Ro'yxatdagi guruh kodi (`1-25`). NULL — ro'yxatga bog'lanmagan. |

## Xavfsizlik
`import_batch` kabi `profiles` ustuni; `public_profiles` viewi uni tanlamaydi,
ommaga chiqmaydi. Yozuvni faqat `postgres` (SQL) yozadi.
*/

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS cohort_group text;

COMMENT ON COLUMN public.profiles.cohort_group IS
  'Guruh/maktab ro''yxatidagi guruh kodi (masalan 1-25); NULL — ro''yxat bilan bog''lanmagan.';

CREATE INDEX IF NOT EXISTS profiles_cohort_group_idx
  ON public.profiles (cohort_group)
  WHERE cohort_group IS NOT NULL;
