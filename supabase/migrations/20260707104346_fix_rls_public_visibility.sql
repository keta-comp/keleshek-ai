-- Allow all authenticated users to see other profiles (needed for teacher join in courses)
CREATE POLICY "profiles_select_public"
  ON profiles FOR SELECT
  TO authenticated, anon
  USING (true);

-- Allow anonymous users to see published courses
CREATE POLICY "courses_select_anon"
  ON courses FOR SELECT
  TO anon
  USING (status = 'published');

-- Allow anonymous users to see modules of published courses
CREATE POLICY "modules_select_anon"
  ON course_modules FOR SELECT
  TO anon
  USING (
    EXISTS (
      SELECT 1 FROM courses
      WHERE courses.id = course_modules.course_id
        AND courses.status = 'published'
    )
  );

-- Allow anonymous users to see lessons of published courses
CREATE POLICY "lessons_select_anon"
  ON lessons FOR SELECT
  TO anon
  USING (
    is_preview = true OR EXISTS (
      SELECT 1 FROM course_modules cm
      JOIN courses c ON c.id = cm.course_id
      WHERE cm.id = lessons.module_id
        AND c.status = 'published'
    )
  );
