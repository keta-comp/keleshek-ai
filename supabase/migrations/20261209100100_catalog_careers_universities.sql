-- ============================================================================
-- Keleshek AI — Faza 2.2: Katalog (kasblar va universitetlar)
--
-- Kasb va universitet ma'lumotlari src/data/*.ts ichidan DB'ga ko'chadi:
-- admin paneli ularni o'zgartira olishi kerak (Faza 7), statik fayl esa faqat
-- seed manbai bo'lib qoladi.
--
-- "Tasdiqlanmagan ma'lumotni ixtiro qilmang" talabi: har bir yozuvda
-- verification_status / source_url / last_verified_at maydonlari bor.
-- ============================================================================

-- ------------------------------------------------------------ kategoriyalar
CREATE TABLE IF NOT EXISTS public.career_categories (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        text NOT NULL UNIQUE,
  name        text NOT NULL,
  description text,
  icon        text,
  order_index integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.careers (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug            text NOT NULL UNIQUE,
  category_id     uuid REFERENCES public.career_categories(id) ON DELETE SET NULL,
  name            text NOT NULL,
  description     text NOT NULL,
  long_description text,
  icon            text,
  image           text,
  salary_min      integer CHECK (salary_min IS NULL OR salary_min >= 0),
  salary_max      integer CHECK (salary_max IS NULL OR salary_max >= 0),
  demand          text NOT NULL DEFAULT 'o''rta' CHECK (demand IN ('yuqori','o''rta','past')),
  study_years     smallint CHECK (study_years IS NULL OR (study_years BETWEEN 1 AND 12)),
  education_level text,
  work_type       text,
  opportunities   text[] NOT NULL DEFAULT '{}',
  tags            text[] NOT NULL DEFAULT '{}',
  is_active       boolean NOT NULL DEFAULT true,
  verification_status text NOT NULL DEFAULT 'unverified'
    CHECK (verification_status IN ('verified','unverified','needs_review')),
  source_url      text,
  last_verified_at timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CHECK (salary_min IS NULL OR salary_max IS NULL OR salary_min <= salary_max)
);

CREATE INDEX IF NOT EXISTS careers_category_idx ON public.careers (category_id);
CREATE INDEX IF NOT EXISTS careers_active_idx ON public.careers (is_active);

CREATE TABLE IF NOT EXISTS public.career_skills (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  career_id  uuid NOT NULL REFERENCES public.careers(id) ON DELETE CASCADE,
  name       text NOT NULL,
  level      smallint NOT NULL DEFAULT 50 CHECK (level BETWEEN 0 AND 100),
  order_index integer NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS career_skills_career_idx ON public.career_skills (career_id);

CREATE TABLE IF NOT EXISTS public.career_subjects (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  career_id  uuid NOT NULL REFERENCES public.careers(id) ON DELETE CASCADE,
  subject    text NOT NULL,
  importance text NOT NULL DEFAULT 'o''rta' CHECK (importance IN ('asosiy','yuqori','o''rta')),
  order_index integer NOT NULL DEFAULT 0,
  UNIQUE (career_id, subject)
);

CREATE TABLE IF NOT EXISTS public.universities (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug            text NOT NULL UNIQUE,
  name            text NOT NULL,
  short_name      text,
  city            text,
  region          text,
  country         text NOT NULL DEFAULT 'O''zbekiston',
  type            text NOT NULL DEFAULT 'davlat' CHECK (type IN ('davlat','xususiy','xorijiy')),
  logo            text,
  image           text,
  description     text,
  rating          numeric(3,2) NOT NULL DEFAULT 0 CHECK (rating >= 0 AND rating <= 5),
  review_count    integer NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  ranking         integer,
  established     integer,
  website         text,
  tuition_min     integer CHECK (tuition_min IS NULL OR tuition_min >= 0),
  tuition_max     integer CHECK (tuition_max IS NULL OR tuition_max >= 0),
  has_grant       boolean NOT NULL DEFAULT false,
  languages       text[] NOT NULL DEFAULT '{}',
  is_active       boolean NOT NULL DEFAULT true,
  verification_status text NOT NULL DEFAULT 'unverified'
    CHECK (verification_status IN ('verified','unverified','needs_review')),
  source_url      text,
  last_verified_at timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS universities_region_idx ON public.universities (region);
CREATE INDEX IF NOT EXISTS universities_type_idx ON public.universities (type);

CREATE TABLE IF NOT EXISTS public.university_programs (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id  uuid NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
  name           text NOT NULL,
  category       text,
  degree_level   text NOT NULL DEFAULT 'bakalavr'
    CHECK (degree_level IN ('bakalavr','magistr','specialist','assistentura','boshqa')),
  tuition_min    integer CHECK (tuition_min IS NULL OR tuition_min >= 0),
  tuition_max    integer CHECK (tuition_max IS NULL OR tuition_max >= 0),
  duration_years smallint CHECK (duration_years IS NULL OR duration_years BETWEEN 1 AND 8),
  language       text,
  has_grant      boolean NOT NULL DEFAULT false,
  verification_status text NOT NULL DEFAULT 'unverified'
    CHECK (verification_status IN ('verified','unverified','needs_review')),
  source_url     text,
  created_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (university_id, name, degree_level)
);

CREATE INDEX IF NOT EXISTS university_programs_university_idx
  ON public.university_programs (university_id);

-- Kirish uchun talab qilinadigan fanlar (universitet yoki dasturlar bo'yicha).
CREATE TABLE IF NOT EXISTS public.university_subjects (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  university_id  uuid NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
  program_id     uuid REFERENCES public.university_programs(id) ON DELETE CASCADE,
  subject        text NOT NULL,
  is_primary     boolean NOT NULL DEFAULT false,
  UNIQUE (university_id, program_id, subject)
);

CREATE TABLE IF NOT EXISTS public.career_universities (
  career_id      uuid NOT NULL REFERENCES public.careers(id) ON DELETE CASCADE,
  university_id  uuid NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
  note           text,
  PRIMARY KEY (career_id, university_id)
);

-- ------------------------------------------------------- saqlangan universitetlar
CREATE TABLE IF NOT EXISTS public.saved_universities (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  university_id uuid NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
  note          text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, university_id)
);

CREATE INDEX IF NOT EXISTS saved_universities_user_idx ON public.saved_universities (user_id);

-- ---------------------------------------------------------------- updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS careers_set_updated_at ON public.careers;
CREATE TRIGGER careers_set_updated_at BEFORE UPDATE ON public.careers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS universities_set_updated_at ON public.universities;
CREATE TRIGGER universities_set_updated_at BEFORE UPDATE ON public.universities
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS teacher_profiles_set_updated_at ON public.teacher_profiles;
CREATE TRIGGER teacher_profiles_set_updated_at BEFORE UPDATE ON public.teacher_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------- RLS
ALTER TABLE public.career_categories  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.careers            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_skills      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_subjects    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_universities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.universities       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.university_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.university_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_universities ENABLE ROW LEVEL SECURITY;

-- Katalog — kirish sahifasidan ham ko'rinadi, shuning uchun anon uchun ochiq.
CREATE POLICY "catalog_select_public" ON public.careers
  FOR SELECT TO anon, authenticated USING (is_active OR public.is_admin());
CREATE POLICY "catalog_write_admin" ON public.careers
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "career_categories_select_public" ON public.career_categories
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "career_categories_write_admin" ON public.career_categories
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "career_skills_select_public" ON public.career_skills
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "career_skills_write_admin" ON public.career_skills
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "career_subjects_select_public" ON public.career_subjects
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "career_subjects_write_admin" ON public.career_subjects
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "career_universities_select_public" ON public.career_universities
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "career_universities_write_admin" ON public.career_universities
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "universities_select_public" ON public.universities
  FOR SELECT TO anon, authenticated USING (is_active OR public.is_admin());
CREATE POLICY "universities_write_admin" ON public.universities
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "university_programs_select_public" ON public.university_programs
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "university_programs_write_admin" ON public.university_programs
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "university_subjects_select_public" ON public.university_subjects
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "university_subjects_write_admin" ON public.university_subjects
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Saqlangan ro'yxat — faqat egasi.
CREATE POLICY "saved_universities_own" ON public.saved_universities
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
