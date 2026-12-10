/*
# Create test_results table for Keleshek AI

## Overview
Stores user career test results. Each result is linked to a user and contains
their selected career matches, scores, and raw answers.

## New Tables

### test_results
| Column       | Type        | Notes                                    |
|--------------|-------------|------------------------------------------|
| id           | uuid        | Primary key                              |
| user_id      | uuid        | References auth.users(id), nullable for guests |
| career_scores| jsonb       | Object mapping career slugs to scores    |
| top_careers  | text[]      | Array of top career slug matches         |
| top_domains  | text[]      | Array of top interest domain IDs         |
| answers      | jsonb       | Raw question answers for analysis        |
| completed_at | timestamptz | When test was completed                  |
| created_at   | timestamptz | Row creation timestamp                   |

## Security

- RLS enabled on test_results.
- Users can only see their own test results.
- Allow anonymous inserts for guests (no user_id required).
- Anonymous results are readable by anyone (for guest flow).

## Notes

1. user_id is nullable to support guest tests without accounts.
2. career_scores stores mapping: { "dasturchi": 85, "dizayner": 72, ... }
3. top_careers is an ordered array of career slug strings.
4. top_domains stores the interest domain results.
*/

CREATE TABLE IF NOT EXISTS test_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  career_scores jsonb NOT NULL DEFAULT '{}',
  top_careers text[] NOT NULL DEFAULT '{}',
  top_domains text[] NOT NULL DEFAULT '{}',
  answers jsonb NOT NULL DEFAULT '{}',
  completed_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE test_results ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "test_results_select_own" ON test_results;
DROP POLICY IF EXISTS "test_results_insert_own" ON test_results;
DROP POLICY IF EXISTS "test_results_update_own" ON test_results;
DROP POLICY IF EXISTS "test_results_select_anon" ON test_results;

-- Authenticated users: read own results
CREATE POLICY "test_results_select_own" ON test_results
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Authenticated users: insert own results
CREATE POLICY "test_results_insert_own" ON test_results
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- Authenticated users: update own results
CREATE POLICY "test_results_update_own" ON test_results
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Anonymous users: can insert (guest tests)
CREATE POLICY "test_results_insert_anon" ON test_results
  FOR INSERT TO anon
  WITH CHECK (user_id IS NULL);

-- Anonymous users: can read their own guest results (by id)
CREATE POLICY "test_results_select_anon" ON test_results
  FOR SELECT TO anon
  USING (user_id IS NULL);

-- Index for user lookup
CREATE INDEX IF NOT EXISTS idx_test_results_user_id ON test_results(user_id);
CREATE INDEX IF NOT EXISTS idx_test_results_created_at ON test_results(created_at DESC);
