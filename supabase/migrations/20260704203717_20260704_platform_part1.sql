/*
# Keleshek AI Multi-Role Platform - Part 1

## Overview
Update existing tables - drop constraint first, then add changes.
*/

-- Drop the old constraint FIRST
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;

-- Now update existing profile roles to new format
UPDATE profiles SET role = 'student' WHERE role = 'o''quvchi';
UPDATE profiles SET role = 'teacher' WHERE role = 'o''qituvchi';
UPDATE profiles SET role = 'parent' WHERE role = 'ota-ona';

-- Add new columns to profiles
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS onboarding_completed boolean DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS onboarding_step integer DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS date_of_birth date;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS gender text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS school text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS region text;

-- Update role default and add new constraint
ALTER TABLE profiles ALTER COLUMN role SET DEFAULT 'student';
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check 
  CHECK (role IN ('student', 'teacher', 'mentor', 'admin', 'parent'));

-- Create onboarding_profiles table
CREATE TABLE IF NOT EXISTS onboarding_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  
  full_name text,
  date_of_birth date,
  gender text,
  region text,
  school text,
  grade integer CHECK (grade >= 7 AND grade <= 11),
  
  favorite_subjects text[] DEFAULT '{}',
  current_grades jsonb DEFAULT '{}',
  olympiads jsonb DEFAULT '[]',
  languages jsonb DEFAULT '[]',
  certificates jsonb DEFAULT '[]',
  
  personality_answers jsonb DEFAULT '{}',
  personality_quiz_completed boolean DEFAULT false,
  
  interview_completed boolean DEFAULT false,
  interview_messages jsonb DEFAULT '[]',
  
  current_step integer DEFAULT 1,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  
  UNIQUE(user_id)
);

ALTER TABLE onboarding_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "onboarding_select_own" ON onboarding_profiles;
CREATE POLICY "onboarding_select_own" ON onboarding_profiles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "onboarding_insert_own" ON onboarding_profiles;
CREATE POLICY "onboarding_insert_own" ON onboarding_profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "onboarding_update_own" ON onboarding_profiles;
CREATE POLICY "onboarding_update_own" ON onboarding_profiles
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);