ALTER TABLE courses
  ADD CONSTRAINT courses_teacher_id_profiles_fkey
  FOREIGN KEY (teacher_id) REFERENCES profiles(id) ON DELETE SET NULL;
