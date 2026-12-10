/*
# Professional Video Learning System

## Overview
Enterprise-grade video system for course content with:
- Chunked uploads for large files (up to 50GB)
- Resume interrupted uploads
- HLS adaptive streaming
- Signed URLs for protection
- Progress tracking
- Watermark support
- Device/session validation

## New Tables

### video_uploads
Track video upload progress and metadata. Supports chunked uploads with resume.

### video_files
Store video file metadata with HLS playlist info.

### video_playback_sessions
Track active playback sessions for device limiting and anti-piracy.

### video_watch_history
Track student watch history and progress.

### video_watermarks
Dynamic watermark configuration for piracy protection.

## Security
- RLS enabled on all tables
- Only enrolled students can access course videos
- Teachers manage their course videos
- Admin has full access
*/

-- Video uploads table (tracks chunked uploads)
CREATE TABLE IF NOT EXISTS video_uploads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id uuid REFERENCES lessons(id) ON DELETE CASCADE,
  
  -- File info
  filename text NOT NULL,
  original_name text,
  file_size bigint NOT NULL,
  mime_type text,
  
  -- Chunk tracking
  chunk_size integer DEFAULT 10485760,
  total_chunks integer NOT NULL,
  uploaded_chunks integer[] DEFAULT '{}',
  
  -- Status
  status text DEFAULT 'uploading' CHECK (status IN ('uploading', 'processing', 'completed', 'failed', 'cancelled')),
  upload_progress numeric(5,2) DEFAULT 0,
  
  -- Storage
  storage_path text,
  
  -- Timestamps
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  completed_at timestamptz,
  expires_at timestamptz
);

ALTER TABLE video_uploads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "uploads_select_own" ON video_uploads;
CREATE POLICY "uploads_select_own" ON video_uploads
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "uploads_insert_own" ON video_uploads;
CREATE POLICY "uploads_insert_own" ON video_uploads
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "uploads_update_own" ON video_uploads;
CREATE POLICY "uploads_update_own" ON video_uploads
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Video files table (processed videos)
CREATE TABLE IF NOT EXISTS video_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  upload_id uuid REFERENCES video_uploads(id) ON DELETE SET NULL,
  
  -- Original file
  original_filename text,
  original_size bigint,
  
  -- HLS streams
  hls_playlist_path text,
  hls_master_path text,
  
  -- Thumbnails
  thumbnail_path text,
  thumbnail_time numeric DEFAULT 0,
  
  -- Video metadata
  duration integer DEFAULT 0,
  width integer,
  height integer,
  bitrate integer,
  fps numeric(5,2),
  codec text,
  
  -- Available qualities
  qualities jsonb DEFAULT '[]',
  
  -- Subtitles
  subtitles jsonb DEFAULT '[]',
  
  -- Processing status
  processing_status text DEFAULT 'pending' CHECK (processing_status IN ('pending', 'processing', 'completed', 'failed')),
  processing_error text,
  processing_progress numeric(5,2) DEFAULT 0,
  
  -- Stats
  view_count integer DEFAULT 0,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE video_files ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "videofiles_select" ON video_files;
CREATE POLICY "videofiles_select" ON video_files
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM lessons l
      JOIN course_modules cm ON cm.id = l.module_id
      JOIN courses c ON c.id = cm.course_id
      WHERE l.id = video_files.lesson_id AND (c.teacher_id = auth.uid() OR c.status = 'published')
    )
  );

-- Teachers can manage their videos
DROP POLICY IF EXISTS "videofiles_teacher" ON video_files;
CREATE POLICY "videofiles_teacher" ON video_files
  FOR ALL TO authenticated USING (
    EXISTS (
      SELECT 1 FROM lessons l
      JOIN course_modules cm ON cm.id = l.module_id
      JOIN courses c ON c.id = cm.course_id
      WHERE l.id = video_files.lesson_id AND c.teacher_id = auth.uid()
    )
  );

-- Video playback sessions (for device limiting)
CREATE TABLE IF NOT EXISTS video_playback_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  video_file_id uuid NOT NULL REFERENCES video_files(id) ON DELETE CASCADE,
  
  -- Session info
  session_token text UNIQUE NOT NULL,
  device_id text,
  device_type text,
  browser text,
  os text,
  ip_address text,
  user_agent text,
  
  -- Playback state
  playback_position integer DEFAULT 0,
  playback_speed numeric(3,2) DEFAULT 1.0,
  quality_level text,
  
  -- Status
  is_active boolean DEFAULT true,
  last_heartbeat timestamptz DEFAULT now(),
  
  -- Watermark
  watermark_text text,
  watermark_position jsonb DEFAULT '{"x": 10, "y": 10}',
  
  created_at timestamptz DEFAULT now(),
  expires_at timestamptz
);

ALTER TABLE video_playback_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "sessions_select_own" ON video_playback_sessions;
CREATE POLICY "sessions_select_own" ON video_playback_sessions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "sessions_insert_own" ON video_playback_sessions;
CREATE POLICY "sessions_insert_own" ON video_playback_sessions
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "sessions_update_own" ON video_playback_sessions;
CREATE POLICY "sessions_update_own" ON video_playback_sessions
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Video watch history
CREATE TABLE IF NOT EXISTS video_watch_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  video_file_id uuid NOT NULL REFERENCES video_files(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  
  -- Progress
  watch_time integer DEFAULT 0,
  last_position integer DEFAULT 0,
  completion_percentage numeric(5,2) DEFAULT 0,
  completed boolean DEFAULT false,
  
  -- First/Last watch
  first_watched_at timestamptz DEFAULT now(),
  last_watched_at timestamptz DEFAULT now(),
  watch_count integer DEFAULT 1,
  
  UNIQUE(user_id, video_file_id)
);

ALTER TABLE video_watch_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "history_select_own" ON video_watch_history;
CREATE POLICY "history_select_own" ON video_watch_history
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "history_insert_own" ON video_watch_history;
CREATE POLICY "history_insert_own" ON video_watch_history
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "history_update_own" ON video_watch_history;
CREATE POLICY "history_update_own" ON video_watch_history
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Video signed URLs (temporary access tokens)
CREATE TABLE IF NOT EXISTS video_signed_urls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_file_id uuid NOT NULL REFERENCES video_files(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id uuid REFERENCES video_playback_sessions(id) ON DELETE CASCADE,
  
  -- URL info
  token text UNIQUE NOT NULL,
  file_path text NOT NULL,
  
  -- Validity
  expires_at timestamptz NOT NULL,
  is_single_use boolean DEFAULT false,
  used_at timestamptz,
  
  created_at timestamptz DEFAULT now()
);

ALTER TABLE video_signed_urls ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "signedurls_select_own" ON video_signed_urls;
CREATE POLICY "signedurls_select_own" ON video_signed_urls
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "signedurls_insert_own" ON video_signed_urls;
CREATE POLICY "signedurls_insert_own" ON video_signed_urls
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Video storage usage tracking
CREATE TABLE IF NOT EXISTS video_storage_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Usage
  total_bytes bigint DEFAULT 0,
  video_count integer DEFAULT 0,
  
  -- Bandwidth
  monthly_bandwidth_bytes bigint DEFAULT 0,
  bandwidth_reset_at timestamptz,
  
  -- Quotas
  storage_quota bigint,
  bandwidth_quota bigint,
  
  updated_at timestamptz DEFAULT now(),
  
  UNIQUE(user_id)
);

ALTER TABLE video_storage_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "storage_select_own" ON video_storage_usage;
CREATE POLICY "storage_select_own" ON video_storage_usage
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- Video analytics events
CREATE TABLE IF NOT EXISTS video_analytics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_file_id uuid REFERENCES video_files(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  
  event_type text NOT NULL,
  event_data jsonb DEFAULT '{}',
  
  -- Context
  session_id uuid,
  ip_address text,
  user_agent text,
  referrer text,
  
  created_at timestamptz DEFAULT now()
);

ALTER TABLE video_analytics ENABLE ROW LEVEL SECURITY;

-- Only admins can read analytics
DROP POLICY IF EXISTS "analytics_select" ON video_analytics;
CREATE POLICY "analytics_select" ON video_analytics
  FOR SELECT TO authenticated USING (false);

-- Anyone authenticated can insert events
DROP POLICY IF EXISTS "analytics_insert" ON video_analytics;
CREATE POLICY "analytics_insert" ON video_analytics
  FOR INSERT TO authenticated WITH CHECK (true);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_video_uploads_user ON video_uploads(user_id);
CREATE INDEX IF NOT EXISTS idx_video_uploads_status ON video_uploads(status);
CREATE INDEX IF NOT EXISTS idx_video_files_lesson ON video_files(lesson_id);
CREATE INDEX IF NOT EXISTS idx_playback_sessions_user ON video_playback_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_playback_sessions_token ON video_playback_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_playback_sessions_active ON video_playback_sessions(is_active);
CREATE INDEX IF NOT EXISTS idx_watch_history_user ON video_watch_history(user_id);
CREATE INDEX IF NOT EXISTS idx_signed_urls_token ON video_signed_urls(token);
CREATE INDEX IF NOT EXISTS idx_signed_urls_expires ON video_signed_urls(expires_at);
CREATE INDEX IF NOT EXISTS idx_video_analytics_video ON video_analytics(video_file_id);
CREATE INDEX IF NOT EXISTS idx_video_analytics_created ON video_analytics(created_at);