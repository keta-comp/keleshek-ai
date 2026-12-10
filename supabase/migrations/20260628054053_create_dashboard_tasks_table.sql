/*
# Create dashboard_tasks table for real-time personal dashboard

## Overview
Stores per-user tasks for the personal dashboard. Each task belongs to an
authenticated user and supports real-time sync via Supabase realtime
subscriptions. Users can create, complete, edit, and delete their own tasks.

## New Tables

### dashboard_tasks
| Column      | Type        | Notes                                          |
|-------------|-------------|------------------------------------------------|
| id          | uuid        | Primary key                                    |
| user_id     | uuid        | References auth.users(id), owner of the task   |
| title       | text        | Task title (required)                          |
| subject     | text        | Subject/category label (e.g. "Matematika")     |
| done        | boolean     | Whether the task is completed (default false)  |
| due_date    | date        | Optional due date                              |
| created_at  | timestamptz | Row creation timestamp                         |
| updated_at  | timestamptz | Last update timestamp (auto)                  |

## Security

- RLS enabled on dashboard_tasks.
- Owner-scoped CRUD: each authenticated user can only access rows they own.
- user_id defaults to auth.uid() so inserts omitting it still satisfy policy.

## Notes

1. user_id is NOT NULL and defaults to auth.uid() so the frontend can insert
   tasks without explicitly passing the owner.
2. updated_at is maintained by a trigger so realtime updates carry fresh
   timestamps.
3. Realtime is enabled on the table so the dashboard reflects changes live.
*/

CREATE TABLE IF NOT EXISTS dashboard_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  subject text NOT NULL DEFAULT 'Boshqa',
  done boolean NOT NULL DEFAULT false,
  due_date date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE dashboard_tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_tasks" ON dashboard_tasks;
CREATE POLICY "select_own_tasks" ON dashboard_tasks
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_tasks" ON dashboard_tasks;
CREATE POLICY "insert_own_tasks" ON dashboard_tasks
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_tasks" ON dashboard_tasks;
CREATE POLICY "update_own_tasks" ON dashboard_tasks
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_tasks" ON dashboard_tasks;
CREATE POLICY "delete_own_tasks" ON dashboard_tasks
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_dashboard_tasks_user_id ON dashboard_tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_dashboard_tasks_created_at ON dashboard_tasks(created_at DESC);

-- Auto-update updated_at on row change
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_dashboard_tasks_updated_at ON dashboard_tasks;
CREATE TRIGGER trg_dashboard_tasks_updated_at
  BEFORE UPDATE ON dashboard_tasks
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE dashboard_tasks;
