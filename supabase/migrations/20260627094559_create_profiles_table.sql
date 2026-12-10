/*
# Create profiles table for Keleshek AI

## Overview
Creates a `profiles` table that stores extra user information beyond what
Supabase auth.users provides. Each row is linked 1-to-1 with an auth.users row.

## New Tables

### profiles
Stores public-facing profile data for each registered user.

| Column       | Type      | Notes                                     |
|--------------|-----------|-------------------------------------------|
| id           | uuid      | Primary key, references auth.users(id)    |
| full_name    | text      | User's full display name                  |
| role         | text      | One of: o'quvchi, o'qituvchi, ota-ona     |
| avatar_url   | text      | Optional profile picture URL              |
| city         | text      | Optional city                             |
| grade        | text      | Optional school grade (for students)      |
| created_at   | timestamptz | Row creation timestamp                  |
| updated_at   | timestamptz | Row update timestamp                    |

## Security

- RLS enabled on profiles.
- Users can read their own profile.
- Users can insert their own profile (on sign-up).
- Users can update their own profile.
- Public profiles are readable by all authenticated users (for mentor listing etc.).

## Notes

1. A trigger automatically creates a profile row whenever a new auth.users row
   is inserted (triggered by Supabase sign-up).
2. The trigger pulls full_name and role from the user's raw_user_meta_data.
3. All policies use auth.uid() for ownership checks.
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  role text DEFAULT 'o''quvchi' CHECK (role IN ('o''quvchi', 'o''qituvchi', 'ota-ona')),
  avatar_url text,
  city text,
  grade text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Policies
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
CREATE POLICY "profiles_select_own" ON profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own" ON profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Trigger: auto-create profile on new user sign-up
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'role', 'o''quvchi')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- updated_at trigger
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_updated_at ON profiles;
CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
