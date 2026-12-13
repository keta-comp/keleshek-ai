-- Qoraqalpoqiston OTMlarini kasb kartalariga bog'lash.
--
-- Muammo: `career_universities`da 24 bog'lanish bor edi — barchasi Toshkent,
-- Samarqand va xalqaro muassasalarga. Nukus abituriyenti natijada o'z shahridagi
-- institutni ko'rmadi, garchi u yerda 'Dasturiy injiniring', 'Axborot
-- xavfsizligi', 'Davolash ishi' kabi haqiqiy yo'nalishlar ochiq bo'lsa ham.
--
-- Bog'lanishlar ixtiyoriy tanlov emas: har biri `university_programs` jadvalidagi
-- aniq dastur nomiga asoslanadi (pastdagi ILIKE sharti). Shu sabab qatorning
-- `note` maydonida manba ko'rsatilgan — katalog qatorini o'chirsangiz, bog'lanish
-- ham keyingi qo'llab-quvvatlashda qayta hisoblanadi.

insert into career_universities (career_id, university_id, note)
select distinct on (c.id, u.id) c.id, u.id,
       'Qoraqalpoqiston: dastur nomi mos kelgani uchun bog‘langan (2026-12-13)'
from universities u
join university_programs p on p.university_id = u.id
join (values
  ('dasturchi', '%dasturiy injiniring%'), ('dasturchi', '%dasturlash%'),
  ('dasturchi', '%kompyuter injiniringi%'), ('dasturchi', '%axborot tizimlari%'),
  ('dasturchi', '%sun%iy intellekt%'),
  ('muhandis', '%injiniring%'), ('muhandis', '%muhandisligi%'),
  ('muhandis', '%telekommunikatsiya%'),
  ('shifokor', '%davolash ishi%'), ('shifokor', '%tibbiyot%'),
  ('shifokor', '%stomatologiya%'), ('shifokor', '%pediatriya%'),
  ('o-qituvchi', '%pedagogika%'), ('o-qituvchi', '%boshlang%ich ta%lim%'),
  ('o-qituvchi', '%maktabgacha%'),
  ('iqtisodchi', '%iqtisodiyot%'), ('iqtisodchi', '%buxgalteriya%'),
  ('iqtisodchi', '%moliya%'),
  ('tadbirkor', '%menejment%'),
  ('dizayner', '%dizayn%'), ('dizayner', '%tasviriy%'),
  ('agronoom', '%agronom%'), ('agronoom', '%qishloq xo%'),
  ('agronoom', '%selektsiya%'), ('agronoom', '%zooinjeneriya%'),
  ('psixolog', '%psixolog%'),
  ('arxitektor', '%arxitektura%'),
  ('yurist', '%huquqshunoslik%')
) as link(career_slug, program_pattern) on p.name ilike link.program_pattern
join careers c on c.slug = link.career_slug
where u.is_active
  and (u.region ilike '%qoraqalp%' or u.city ilike '%nukus%'
       or u.name ilike '%qoraqalp%' or u.name ilike '%nukus%')
on conflict (career_id, university_id) do nothing;
