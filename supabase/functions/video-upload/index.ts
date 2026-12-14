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

const MAX_CHUNK_BYTES = 25 * 1024 * 1024;

interface VideoUploadRow {
  id: string;
  user_id: string;
  lesson_id: string | null;
  filename: string;
  original_name: string | null;
  file_size: number;
  mime_type: string | null;
  total_chunks: number;
  uploaded_chunks: number[] | null;
  status: string;
  expires_at: string | null;
}

function reply(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: jsonHeaders });
}

function chunkPath(uploadId: string, index: number) {
  return `chunks/${uploadId}/${index.toString().padStart(6, '0')}.chunk`;
}

/**
 * Chunk yo‘q bo‘lsa yarim faylni «tayyor» deb yozmaymiz: yig‘ish
 * jarayoni butunlay to‘xtaydi va upload «failed» bo‘ladi.
 */
async function failUpload(uploadId: string, reason: string) {
  console.error(`video-upload ${uploadId} muvaffaqiyatsiz: ${reason}`);
  await supabase.from('video_uploads').update({ status: 'failed', updated_at: new Date().toISOString() }).eq('id', uploadId);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders });

  const authHeader = req.headers.get('Authorization');
  const token = authHeader?.replace(/^Bearer\s+/i, '').trim();
  if (!token) return reply(401, { error: 'Token kerak' });

  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  const userId = userError ? null : userData?.user?.id ?? null;
  if (!userId) return reply(401, { error: 'Sessiya yaroqsiz' });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return reply(400, { error: 'multipart/form-data kutildi' });
  }

  const chunk = form.get('chunk');
  const uploadId = form.get('uploadId') as string | null;
  const chunkIndex = Number(form.get('chunkIndex'));

  if (!(chunk instanceof File) || !uploadId || !Number.isInteger(chunkIndex) || chunkIndex < 0) {
    return reply(400, { error: 'chunk, uploadId va chunkIndex talab qilinadi' });
  }
  if (chunk.size > MAX_CHUNK_BYTES) {
    return reply(413, { error: `Chunk hajmi ${MAX_CHUNK_BYTES / 1024 / 1024}MB dan oshdi` });
  }

  try {
    const { data: uploadRows, error: fetchError } = await supabase
      .from('video_uploads')
      .select('id, user_id, lesson_id, filename, original_name, file_size, mime_type, total_chunks, uploaded_chunks, status, expires_at')
      .eq('id', uploadId)
      .limit(1);

    const upload = (uploadRows ?? [])[0] as VideoUploadRow | undefined;
    if (fetchError || !upload) return reply(404, { error: 'Upload topilmadi' });
    // Xavfsizlik: upload qatori JWT egasiga tegishli bo‘lishi shart — aks
    // holda birovning upload_id’sini bilgan har kim video qo‘sha olardi.
    if (upload.user_id !== userId) return reply(403, { error: 'Bu upload sizga tegishli emas' });
    if (upload.status !== 'uploading') return reply(409, { error: `Upload holati: ${upload.status}` });
    if (upload.expires_at && new Date(upload.expires_at).getTime() < Date.now()) {
      return reply(410, { error: 'Upload muddati tugagan' });
    }
    if (!upload.lesson_id) return reply(400, { error: 'Upload darsga bog‘lanmagan' });

    const { data: canManage, error: manageError } = await supabase.rpc('can_manage_lesson', {
      p_lesson_id: upload.lesson_id,
      p_user_id: userId,
    });
    if (manageError) return reply(500, { error: `Huquq tekshirilmadi: ${manageError.message}` });
    if (canManage !== true) return reply(403, { error: 'Bu darsga video yuklash huquqi yo‘q' });

    // `total_chunks` mijoz so‘ziga ishonmaymiz — bazadagi qiymat asos.
    const totalChunks = upload.total_chunks;
    if (chunkIndex >= totalChunks) return reply(400, { error: 'chunkIndex total_chunks dan katta' });

    const buffer = await chunk.arrayBuffer();
    // `videos` bucket'i faqat video/* MIME’larni qabul qiladi — chunk ham shu
    // turda yoziladi, aks holda bucket cheklovi har bir chunkni rad etadi.
    const { error: chunkError } = await supabase.storage
      .from('videos')
      .upload(chunkPath(uploadId, chunkIndex), buffer, { contentType: upload.mime_type || 'video/mp4', upsert: true });
    if (chunkError) return reply(502, { error: `Chunk saqlanmadi: ${chunkError.message}` });

    const received = new Set<number>([...(upload.uploaded_chunks ?? []), chunkIndex]);
    const stored = [...received].sort((a, b) => a - b);

    await supabase
      .from('video_uploads')
      .update({
        uploaded_chunks: stored,
        upload_progress: Math.round((stored.length / totalChunks) * 10000) / 100,
        updated_at: new Date().toISOString(),
      })
      .eq('id', uploadId);

    if (stored.length < totalChunks) {
      return reply(200, { success: true, chunkIndex, uploadedChunks: stored.length, totalChunks });
    }

    const parts: Uint8Array[] = [];
    for (let i = 0; i < totalChunks; i++) {
      const { data: blob, error: downloadError } = await supabase.storage.from('videos').download(chunkPath(uploadId, i));
      if (downloadError || !blob) {
        await failUpload(uploadId, `chunk ${i} yo‘q`);
        return reply(500, { error: `Upload yakunlanmadi: ${i}-chunk topilmadi` });
      }
      parts.push(new Uint8Array(await blob.arrayBuffer()));
    }

    const combined = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
    let offset = 0;
    for (const part of parts) {
      combined.set(part, offset);
      offset += part.length;
    }

    const finalPath = `videos/${uploadId}/${upload.filename}`;
    const { error: finalError } = await supabase.storage
      .from('videos')
      .upload(finalPath, combined, { contentType: upload.mime_type || 'video/mp4', upsert: true });
    if (finalError) {
      await failUpload(uploadId, 'birlashtirilgan fayl yozilmadi');
      return reply(502, { error: `Fayl saqlanmadi: ${finalError.message}` });
    }

    // Transkod ishlatilmagan muhit: HLS va sifatlar IXTIYORIGA yozilmaydi.
    // `processing_status = completed` fayl tayyor ekanini bildiradi,
    // `qualities: []` esa pleylistga asl fayl berilishini.
    const { data: videoFile, error: videoError } = await supabase
      .from('video_files')
      .insert({
        lesson_id: upload.lesson_id,
        upload_id: uploadId,
        original_filename: upload.original_name ?? upload.filename,
        original_size: upload.file_size,
        storage_path: finalPath,
        duration: null,
        qualities: [],
        hls_playlist_path: null,
        processing_status: 'completed',
      })
      .select('id')
      .single();
    if (videoError || !videoFile) {
      await failUpload(uploadId, videoError?.message ?? 'video_files yozilmadi');
      return reply(500, { error: `Video yozuvi yaratilmadi: ${videoError?.message ?? 'javob boʻsh'}` });
    }

    await supabase
      .from('video_uploads')
      .update({ status: 'completed', upload_progress: 100, storage_path: finalPath, completed_at: new Date().toISOString() })
      .eq('id', uploadId);

    for (let i = 0; i < totalChunks; i++) {
      await supabase.storage.from('videos').remove([chunkPath(uploadId, i)]);
    }

    return reply(200, {
      success: true,
      uploadId,
      videoFileId: videoFile.id,
      storagePath: finalPath,
      uploadedChunks: totalChunks,
      totalChunks,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return reply(500, { error: 'Server xatosi' });
  }
});
