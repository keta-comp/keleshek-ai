-- Adaptiv (shoxlanuvchi) kasb testi: savol faqat oldingi javobga qarab ko'rinadi.
--
-- `show_if` bo'sh (null) bo'lsa — savol har bir o'quvchiga ko'rsatiladi.
-- Dol formati: [{"when":"INT-07","options":["coding"]},{"when":"INT-08","options":["it"]}]
-- — shartlardan BITTASI bajarilsa shox ochiladi (YOKI). `min` slider savollari uchun.
--
-- Ilova ustunni o'qiy olmasa (migratsiya qo'llanmasa) statik bankka qaytadi:
-- `assessmentSource` yetishmaydigan bankni bildan ishlatmaydi.

alter table public.assessment_questions
  add column if not exists show_if jsonb;

comment on column public.assessment_questions.show_if is
  'Adaptiv shox shartlari (jsonb massiv). null — savol har doim ko''rinadi.';

-- Shartlar tuzilmasi bazada ham buzilmasin: massiv, bo'sh emas, har elementda
-- `when` va kamida bitta `options`/`min` bo'lishi kerak. (CHECK ichida ostso'rov
-- taqiqlangan — shuning uchun jsonpath.) Kod tomonidagi to'liqroq tekshiruv:
-- npm run verify:scoring §10 — trigger va variant kalitlari bankda mavjudligi.
alter table public.assessment_questions
  drop constraint if exists assessment_questions_show_if_shape;

alter table public.assessment_questions
  add constraint assessment_questions_show_if_shape
  check (
    show_if is null
    or (
      jsonb_typeof(show_if) = 'array'
      and jsonb_array_length(show_if) > 0
      and not jsonb_path_exists(
        show_if,
        '$[*] ? (!exists(@.when) || @.when == "" || (!exists(@.options) && !exists(@.min)))'
      )
    )
  );
