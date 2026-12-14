import { createClient } from 'npm:@supabase/supabase-js@2';

const SITE_ORIGIN = Deno.env.get('SITE_ORIGIN');
// Sozlanmagan holatda ham yovvoyi origin ruxsat etilmaydi (lokal stack `*` ni
// o'zi beradi — local-stack/server.mjs).
const corsHeaders = {
  'Access-Control-Allow-Origin': SITE_ORIGIN || 'https://keleshek-ai.uz',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};
const jsonHeaders = { ...corsHeaders, 'Content-Type': 'application/json' };

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

const SIGN_TTL_SECONDS = 3600;
const MAX_CONCURRENT_DEVICES = 3;

interface VideoFile {
  id: string;
  lesson_id: string;
  upload_id: string | null;
  original_filename: string | null;
  storage_path: string | null;
  hls_playlist_path: string | null;
  duration: number | null;
  qualities: string[] | null;
}

interface PlaybackSession {
  id: string;
  user_id: string;
  video_file_id: string;
  lesson_id: string | null;
  session_token: string;
  is_active: boolean;
}

function reply(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: jsonHeaders });
}

// Generate secure token
function generateToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Token bazada XOH ATASIDA saqlanmaydi — faqat SHA-256 lohai.
 * Maqsad: `video_playback_sessions` qatori sizib chiqsa ham (backup, admin
 * so'rovi, log) sessiyani qayta ishlatib bo'lmasin. Xom token faqat bitta
 * javobda (`init_session`) mijozga qaytariladi va keyin hech qayerda
 * yozilmaydi / chop etilmaydi.
 */
async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Sessiyani tekshirib qaytaradi. Uch shart bir vaqtda: token xomi
 * shu sessiyaga tegishli, sessiya jonli, va muddati o'tmagan.
 * Xato holatlarida token matni hech qayerga yozilmaydi.
 */
async function loadOwnedSession(rawToken: string, userId: string): Promise<PlaybackSession | null> {
  const tokenHash = await hashToken(rawToken);
  const { data, error } = await supabase
    .from('video_playback_sessions')
    .select('id, user_id, video_file_id, lesson_id, session_token, is_active, expires_at')
    .eq('session_token', tokenHash)
    .eq('user_id', userId)
    .eq('is_active', true)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle();
  if (error) throw new Error(`sessiya oʻqilmadi: ${error.message}`);
  return (data as unknown as PlaybackSession | null) ?? null;
}

/**
 * Fayl yoʻli: HLS boʻlsa pleylist; boʻlmasa bucketdagi asl fayl
 * (`storage_path` — transkod yoʻq muhit) yoki `video-upload` yigʻgan
 * `videos/<upload_id>/<filename>`. `video_files` yozuvi yoʻq boʻlsa hech
 * narsa ixtiyoriga bermaymiz — 404.
 */
function filePathOf(videoFile: VideoFile): string | null {
  if (videoFile.hls_playlist_path) return videoFile.hls_playlist_path;
  if (videoFile.storage_path) return videoFile.storage_path;
  if (videoFile.upload_id && videoFile.original_filename) {
    return `videos/${videoFile.upload_id}/${videoFile.original_filename}`;
  }
  return null;
}

async function createSignedUrl(videoPath: string, expiresIn: number = SIGN_TTL_SECONDS): Promise<string> {
  const { data, error } = await supabase.storage.from('videos').createSignedUrl(videoPath, expiresIn);
  // storage-js `signedUrl` (to‘liq manzil) qaytaradi; eski versiyalar
  // `signedURL` nisbiy yo‘lini beradi — ikkalasi ham ishlaydi.
  const value = data as { signedUrl?: string; signedURL?: string } | null;
  const raw = value?.signedUrl ?? value?.signedURL;
  if (error || !raw) {
    throw new Error(`signed URL yaratilmadi: ${error?.message ?? 'javob boʻsh'}`);
  }
  return raw.startsWith('http') ? raw : `${supabaseUrl}${raw.startsWith('/') ? '' : '/'}${raw}`;
}

/** Yurish huquqi — RLS’dagi `lessons_select` bilan BIR xil qoida. */
async function canViewLesson(lessonId: string, userId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('can_view_lesson', {
    p_lesson_id: lessonId,
    p_user_id: userId,
  });
  if (error) throw new Error(`huquq tekshirilmadi: ${error.message}`);
  return data === true;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return reply(400, { error: 'JSON tanasi kutildi' });
  }
  const action = body.action as string | undefined;

  // Foydalanuvchi — `functions.invoke` yuborgan JWT’dan (mijoz anon kalitni
  // qo‘ymaydi; service_role kaliti faqat shu funksiyaning ichida).
  const authHeader = req.headers.get('Authorization');
  let userId: string | null = null;
  if (authHeader) {
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    const { data } = await supabase.auth.getUser(token);
    userId = data?.user?.id ?? null;
  }

  try {
    switch (action) {
      case 'init_session': {
        const lessonId = body.lessonId as string | undefined;
        const videoId = body.videoId as string | undefined;
        if (!userId) return reply(401, { error: 'Unauthorized' });
        if (!lessonId) return reply(400, { error: 'lessonId talab qilinadi' });

        if (!(await canViewLesson(lessonId, userId))) {
          return reply(403, { error: 'Access denied' });
        }

        const { data: files, error: fileError } = await supabase
          .from('video_files')
          .select('id, lesson_id, upload_id, original_filename, storage_path, hls_playlist_path, duration, qualities')
          .eq('lesson_id', lessonId)
          .eq('processing_status', 'completed');
        if (fileError) return reply(500, { error: fileError.message });

        const videoFile = ((files ?? []) as unknown as VideoFile[]).find(f => !videoId || f.id === videoId) ?? null;
        if (!videoFile) return reply(404, { error: 'Video not found' });

        const videoPath = filePathOf(videoFile);
        if (!videoPath) return reply(404, { error: 'Fayl yoʻli yozilmagan' });

        // Bir vaqtda ko‘tariladigan qurilmalar cheki — eng eski sessiya yopiladi.
        const { data: activeSessions } = await supabase
          .from('video_playback_sessions')
          .select('id, last_heartbeat')
          .eq('user_id', userId)
          .eq('is_active', true)
          .gt('last_heartbeat', new Date(Date.now() - 60_000).toISOString())
          .order('last_heartbeat', { ascending: true });

        const stale = (activeSessions ?? []) as { id: string }[];
        if (stale.length >= MAX_CONCURRENT_DEVICES) {
          for (const session of stale.slice(0, stale.length - MAX_CONCURRENT_DEVICES + 1)) {
            await supabase.from('video_playback_sessions').update({ is_active: false }).eq('id', session.id);
          }
        }

        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', userId)
          .maybeSingle();

        // `profiles.email` jadvalda yo‘q — suv belgisi faqat saqlangan ism va sana.
        const watermarkText = `${profile?.full_name || 'Foydalanuvchi'} | ${new Date().toLocaleDateString('uz-UZ')}`;
        const sessionToken = generateToken();
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

        const { error: insertError } = await supabase.from('video_playback_sessions').insert({
          user_id: userId,
          video_file_id: videoFile.id,
          lesson_id: videoFile.lesson_id,
          // Xom token emas — SHA-256 lohai (qarang: hashToken).
          session_token: await hashToken(sessionToken),
          watermark_text: watermarkText,
          is_active: true,
          last_heartbeat: new Date().toISOString(),
          expires_at: expiresAt,
        });
        if (insertError) return reply(500, { error: insertError.message });

        const signedUrl = await createSignedUrl(videoPath);

        // Har bir sessiya uchun token yozib qo‘yamiz: keyinchalik «kim, qachon,
        // qaysi fayl» degan text/plain so‘rovlari shu yozuvga tayanganadi.
        await supabase.from('video_signed_urls').insert({
          video_file_id: videoFile.id,
          user_id: userId,
          session_id: null,
          token: await hashToken(generateToken()),
          file_path: videoPath,
          expires_at: new Date(Date.now() + SIGN_TTL_SECONDS * 1000).toISOString(),
        });

        return reply(200, {
          success: true,
          sessionToken,
          signedUrl,
          watermarkText,
          duration: videoFile.duration ?? 0,
          qualities: videoFile.qualities ?? [],
        });
      }

      case 'heartbeat': {
        const sessionToken = body.sessionToken as string | undefined;
        const currentTime = typeof body.currentTime === 'number' ? body.currentTime : 0;
        // JWT majburiy: tokenning o'zi yetarli emas — sessiya egasi ham
        // tekshiriladi (qarang: loadOwnedSession).
        if (!userId) return reply(401, { error: 'Unauthorized' });
        if (!sessionToken) return reply(400, { error: 'Missing session token' });

        const existing = await loadOwnedSession(sessionToken, userId);
        if (!existing) return reply(401, { error: 'Invalid or expired session' });

        const { error: updateError } = await supabase
          .from('video_playback_sessions')
          .update({ last_heartbeat: new Date().toISOString(), playback_position: Math.floor(currentTime) })
          .eq('id', existing.id)
          .eq('user_id', userId);
        if (updateError) return reply(500, { error: updateError.message });

        const session = existing;
        const { data: fileRow } = await supabase
          .from('video_files')
          .select('id, lesson_id, duration')
          .eq('id', session.video_file_id)
          .maybeSingle();
        const videoFile = (fileRow ?? null) as Pick<VideoFile, 'id' | 'lesson_id' | 'duration'> | null;
        const lessonId = session.lesson_id ?? videoFile?.lesson_id ?? null;
        // `video_watch_history.lesson_id NOT NULL` — darsnisiz yozuv yaratmaymiz.
        if (!lessonId) return reply(200, { success: true, skipped: 'lesson_id yoʻq' });

        const position = Math.max(0, Math.round(currentTime));
        const { data: history } = await supabase
          .from('video_watch_history')
          .select('watch_time')
          .eq('user_id', session.user_id)
          .eq('video_file_id', session.video_file_id)
          .maybeSingle();
        // Orqaga sakrashni «ko‘rilgan vaqt»ga qo‘shmaymiz.
        const step = Math.max(0, position - Math.round((history?.watch_time as number | undefined) ?? 0));
        const total = videoFile?.duration ?? 0;
        const percentage = total > 0 ? Math.min(100, Math.round((position / total) * 100)) : 0;

        const { error: historyError } = await supabase.from('video_watch_history').upsert(
          {
            user_id: session.user_id,
            video_file_id: session.video_file_id,
            lesson_id: lessonId,
            watch_time: (history?.watch_time as number | undefined ?? 0) + step,
            last_position: position,
            completion_percentage: percentage,
            completed: total > 0 && percentage >= 95,
            last_watched_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,video_file_id' }
        );
        if (historyError) return reply(500, { error: historyError.message });

        // Dars holati shu yerdan: 95% real ko‘rilgan bo‘lsa dars yakunlangan,
        // kurs bosqichi trigger orqali qayta hisoblanadi. Mijoz bu funksiyani
        // chaqira olmaydi — yozuv faqat tekshirilgan sessiyadan keladi.
        const { data: synced, error: syncError } = await supabase.rpc('apply_watch_completion', {
          p_user_id: session.user_id,
          p_lesson_id: lessonId,
          p_position: position,
          p_total: total,
        });
        if (syncError) return reply(500, { error: syncError.message });

        const done = total > 0 && percentage >= 95;
        return reply(200, {
          success: true,
          // DB'dagi holat bilan bir xil: yakunlangan dars — 100%.
          lessonPercent: done ? 100 : percentage,
          completed: done,
          coursePercent: typeof synced === 'number' ? synced : null,
        });
      }

      case 'end_session': {
        const sessionToken = body.sessionToken as string | undefined;
        if (!userId) return reply(401, { error: 'Unauthorized' });
        if (!sessionToken) return reply(400, { error: 'Missing session token' });

        const session = await loadOwnedSession(sessionToken, userId);
        if (!session) return reply(401, { error: 'Invalid or expired session' });

        const { error: endError } = await supabase
          .from('video_playback_sessions')
          .update({ is_active: false })
          .eq('id', session.id)
          .eq('user_id', userId);
        if (endError) return reply(500, { error: endError.message });
        return reply(200, { success: true });
      }

      case 'get_signed_url': {
        const sessionToken = body.sessionToken as string | undefined;
        const quality = body.quality as string | undefined;
        if (!userId) return reply(401, { error: 'Unauthorized' });
        if (!sessionToken) return reply(400, { error: 'Missing session token' });

        const session = await loadOwnedSession(sessionToken, userId);
        if (!session) return reply(401, { error: 'Invalid or expired session' });
        const { data: fileRow } = await supabase
          .from('video_files')
          .select('id, lesson_id, upload_id, original_filename, storage_path, hls_playlist_path, duration, qualities')
          .eq('id', session.video_file_id)
          .maybeSingle();
        const videoFile = (fileRow ?? null) as VideoFile | null;
        // Sessiya ochilgandan beri huquq yo'qolgan bo'lishi mumkin (yozuv
        // bekor qilindi, kurs o'chirildi) — URL berishdan oldin qayta tekshiriladi.
        const grantLessonId = session.lesson_id ?? videoFile?.lesson_id ?? null;
        if (!grantLessonId || !(await canViewLesson(grantLessonId, userId))) {
          return reply(403, { error: 'Access denied' });
        }
        const basePath = videoFile ? filePathOf(videoFile) : null;
        if (!basePath) return reply(404, { error: 'Video fayl topilmadi' });

        const path =
          quality && (videoFile!.qualities ?? []).includes(quality) && basePath.endsWith('master.m3u8')
            ? basePath.replace('master.m3u8', `${quality}.m3u8`)
            : basePath;

        const signedUrl = await createSignedUrl(path, 600);

        await supabase.from('video_analytics').insert({
          video_file_id: videoFile!.id,
          user_id: session.user_id,
          lesson_id: session.lesson_id ?? videoFile!.lesson_id,
          event_type: 'segment_request',
          event_data: { quality: quality ?? null, session_id: session.id },
        });

        return reply(200, { signedUrl });
      }

      default:
        return reply(400, { error: 'Invalid action' });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Video playback error:', message);
    return reply(500, { error: message });
  }
});
