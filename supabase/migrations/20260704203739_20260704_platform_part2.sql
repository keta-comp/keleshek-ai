/*
# Keleshek AI Platform - Part 2: AI Reports and Courses

## Overview
Create tables for AI career reports, courses, modules, and lessons.
*/

-- Create ai_career_reports table
CREATE TABLE IF NOT EXISTS ai_career_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  
  personality_type text,
  personality_summary text,
  
  strengths jsonb DEFAULT '[]',
  weaknesses jsonb DEFAULT '[]',
  learning_style text,
  soft_skills jsonb DEFAULT '[]',
  technical_potential integer DEFAULT 0,
  communication_score integer DEFAULT 0,
  leadership_score integer DEFAULT 0,
  creativity_score integer DEFAULT 0,
  analytical_score integer DEFAULT 0,
  
  career_recommendations jsonb DEFAULT '[]',
  roadmap jsonb DEFAULT '[]',
  
  recommended_universities jsonb DEFAULT '[]',
  recommended_exams jsonb DEFAULT '[]',
  recommended_subjects jsonb DEFAULT '[]',
  recommended_certifications jsonb DEFAULT '[]',
  recommended_scholarships jsonb DEFAULT '[]',
  recommended_courses jsonb DEFAULT '[]',
  
  interview_transcript jsonb DEFAULT '[]',
  generated_at timestamptz DEFAULT now(),
  
  UNIQUE(user_id)
);

ALTER TABLE ai_career_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "reports_select_own" ON ai_career_reports;
CREATE POLICY "reports_select_own" ON ai_career_reports
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "reports_insert_own" ON ai_career_reports;
CREATE POLICY "reports_insert_own" ON ai_career_reports
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "reports_update_own" ON ai_career_reports;
CREATE POLICY "reports_update_own" ON ai_career_reports
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Create courses table
CREATE TABLE IF NOT EXISTS courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  
  title text NOT NULL,
  description text,
  category text,
  thumbnail_url text,
  
  price numeric(10,2) DEFAULT 0,
  is_free boolean DEFAULT false,
  
  enrollment_count integer DEFAULT 0,
  rating numeric(3,2) DEFAULT 0,
  review_count integer DEFAULT 0,
  
  has_certificate boolean DEFAULT false,
  certificate_template_url text,
  
  status text DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  published_at timestamptz
);

ALTER TABLE courses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "courses_select_all" ON courses;
CREATE POLICY "courses_select_all" ON courses
  FOR SELECT TO authenticated USING (
    teacher_id = auth.uid() OR status = 'published'
  );

DROP POLICY IF EXISTS "courses_insert_teacher" ON courses;
CREATE POLICY "courses_insert_teacher" ON courses
  FOR INSERT TO authenticated WITH CHECK (teacher_id = auth.uid());

DROP POLICY IF EXISTS "courses_update_teacher" ON courses;
CREATE POLICY "courses_update_teacher" ON courses
  FOR UPDATE TO authenticated USING (teacher_id = auth.uid()) WITH CHECK (teacher_id = auth.uid());

DROP POLICY IF EXISTS "courses_delete_teacher" ON courses;
CREATE POLICY "courses_delete_teacher" ON courses
  FOR DELETE TO authenticated USING (teacher_id = auth.uid());

-- Create course_modules table
CREATE TABLE IF NOT EXISTS course_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  
  title text NOT NULL,
  description text,
  order_index integer NOT NULL DEFAULT 0,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE course_modules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "modules_select" ON course_modules;
CREATE POLICY "modules_select" ON course_modules
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM courses WHERE courses.id = course_modules.course_id AND (courses.teacher_id = auth.uid() OR courses.status = 'published'))
  );

DROP POLICY IF EXISTS "modules_insert_teacher" ON course_modules;
CREATE POLICY "modules_insert_teacher" ON course_modules
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM courses WHERE courses.id = course_modules.course_id AND courses.teacher_id = auth.uid())
  );

DROP POLICY IF EXISTS "modules_update_teacher" ON course_modules;
CREATE POLICY "modules_update_teacher" ON course_modules
  FOR UPDATE TO authenticated USING (
    EXISTS (SELECT 1 FROM courses WHERE courses.id = course_modules.course_id AND courses.teacher_id = auth.uid())
  );

DROP POLICY IF EXISTS "modules_delete_teacher" ON course_modules;
CREATE POLICY "modules_delete_teacher" ON course_modules
  FOR DELETE TO authenticated USING (
    EXISTS (SELECT 1 FROM courses WHERE courses.id = course_modules.course_id AND courses.teacher_id = auth.uid())
  );

-- Create lessons table
CREATE TABLE IF NOT EXISTS lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id uuid NOT NULL REFERENCES course_modules(id) ON DELETE CASCADE,
  
  title text NOT NULL,
  description text,
  order_index integer NOT NULL DEFAULT 0,
  
  content_type text DEFAULT 'video' CHECK (content_type IN ('video', 'text', 'quiz', 'assignment')),
  text_content text,
  
  video_url text,
  video_duration integer DEFAULT 0,
  
  attachments jsonb DEFAULT '[]',
  
  is_preview boolean DEFAULT false,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "lessons_select" ON lessons;
CREATE POLICY "lessons_select" ON lessons
  FOR SELECT TO authenticated USING (
    is_preview = true OR
    EXISTS (
      SELECT 1 FROM course_modules cm
      JOIN courses c ON c.id = cm.course_id
      WHERE cm.id = lessons.module_id AND (c.teacher_id = auth.uid() OR c.status = 'published')
    )
  );

DROP POLICY IF EXISTS "lessons_insert_teacher" ON lessons;
CREATE POLICY "lessons_insert_teacher" ON lessons
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM course_modules cm
      JOIN courses c ON c.id = cm.course_id
      WHERE cm.id = lessons.module_id AND c.teacher_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "lessons_update_teacher" ON lessons;
CREATE POLICY "lessons_update_teacher" ON lessons
  FOR UPDATE TO authenticated USING (
    EXISTS (
      SELECT 1 FROM course_modules cm
      JOIN courses c ON c.id = cm.course_id
      WHERE cm.id = lessons.module_id AND c.teacher_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "lessons_delete_teacher" ON lessons;
CREATE POLICY "lessons_delete_teacher" ON lessons
  FOR DELETE TO authenticated USING (
    EXISTS (
      SELECT 1 FROM course_modules cm
      JOIN courses c ON c.id = cm.course_id
      WHERE cm.id = lessons.module_id AND c.teacher_id = auth.uid()
    )
  );