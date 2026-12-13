-- Rasmiy o'qish yo'nalishlari va kirish fanlari (Fan-1 / Fan-2).
--
-- Muammo: natijalar sahifasi "shu kasbga mos OTM"ni ko'rsatadi, lekin
-- abituriyent qaysi 8 xonali RASMIY YO'NALISHGA topshirishini va unda qaysi
-- ikki fandan imtihon berishini bilmaydi. `university_programs` — OTM ichidagi
-- dastur nomi; u milliy tasnif kodini va kirish fanlarini saqlamaydi.
--
-- Shu sabab alohida katalog: `study_directions` (milliy tasnif, kod unikal) va
-- `career_directions` (kasb → yo'nalish bog'lanishi). Har qatorda source_url va
-- source_year majburiy — manbasiz yo'nalish kiritilmaydi.

CREATE TABLE IF NOT EXISTS public.study_directions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code        text NOT NULL UNIQUE CHECK (code ~ '^[0-9]{8}$'),
  name        text NOT NULL,
  group_name  text,
  degree_level text NOT NULL DEFAULT 'bakalavr'
    CHECK (degree_level IN ('bakalavr','magistr','specialist','boshqa')),
  fan1        text NOT NULL,
  fan2        text NOT NULL,
  fan_note    text,
  -- Fanlar majmuasidagi jadval qatori (T/r ustuni) — audit izi.
  source_row  smallint,
  source_url  text NOT NULL,
  source_year text,
  verification_status text NOT NULL DEFAULT 'verified'
    CHECK (verification_status IN ('verified','unverified','needs_review')),
  is_active   boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS study_directions_active_idx
  ON public.study_directions (is_active);

CREATE TABLE IF NOT EXISTS public.career_directions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  career_id    uuid NOT NULL REFERENCES public.careers(id) ON DELETE CASCADE,
  direction_id uuid NOT NULL REFERENCES public.study_directions(id) ON DELETE CASCADE,
  priority     smallint NOT NULL DEFAULT 0,
  note         text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (career_id, direction_id)
);

CREATE INDEX IF NOT EXISTS career_directions_career_idx
  ON public.career_directions (career_id);
CREATE INDEX IF NOT EXISTS career_directions_direction_idx
  ON public.career_directions (direction_id);

ALTER TABLE public.study_directions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_directions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "study_directions_select_public" ON public.study_directions
  FOR SELECT TO anon, authenticated USING (is_active OR public.is_admin());
CREATE POLICY "study_directions_write_admin" ON public.study_directions
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "career_directions_select_public" ON public.career_directions
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "career_directions_write_admin" ON public.career_directions
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
