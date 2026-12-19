import { createClient } from 'npm:@supabase/supabase-js@2';
import {
  abortMultipartUpload,
  completeMultipartUpload,
  createMultipartUpload,
  headObject,
  listParts,
  objectStoreConfig,
  partUploadUrl,
} from '../_shared/objectStore.mjs';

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

// ——— Oracle (S3-uyg‘un) multipart chegaralari ———
// S3 bo‘lakni 5 MB dan kichik, 9999 tadan ko‘p qabul qilmaydi. Katta faylga
// bo‘lak hajmini ko‘paytirib javob beramiz (50 GB → 6 MB bo‘lak).
const OCI_MIN_PART = 5 * 1024 * 1024;
const OCI_MAX_PARTS = 9999;
// Bir so‘rovda nechta presigned havola beriladi: brauzer shu qatorni yuborib
// bo‘lgach yangisini so‘raydi — 15 daqiqalik havola eskirmaydi.
const PART_URL_BATCH = 12;
const PART_URL_TTL = 900;

// `VIDEO_PROVIDER=oracle` bo‘lmasa butunlay NULL: funksiya eski Supabase
// yo‘lida ishlaydi va «init» javobi `backend: "supabase"` bo‘ladi.
const objectStore = objectStoreConfig(Deno.env);

interface VideoUploadRow {
  id: string;
  user_id: string;
  lesson_id: string | null;
  filename: string;
  original_name: string | null;
  file_size: number;
  mime_type: string | null;
  chunk_size: number | null;
  total_chunks: number;
  uploaded_chunks: number[] | null;
  status: string;
  expires_at: string | null;
  object_key: string | null;
  object_upload_id: string | null;
  storage_backend: string | null;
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

/* ------------------------------------------------------------ Oracle (S3) yo‘li */

/** Obyekt kalitiga kiradigan fayl nomi: yo‘l bo‘laklari, nuqtalar va `..`
 *  tashqarida — kalit imzolangan URL’ga aylanadi, shuning uchun tozalanadi. */
function safeName(raw: string) {
  const base = String(raw || 'video.mp4').split(/[\\/]/).pop() ?? 'video.mp4';
  const clean = base.replace(/[^A-Za-z0-9._ -]/g, '_').replace(/^\.+/, '').slice(0, 120);
  return clean || 'video.mp4';
}

function partSizeFor(size: number) {
  const needed = Math.ceil(size / OCI_MAX_PARTS);
  return Math.max(OCI_MIN_PART, Math.ceil(needed / (1024 * 1024)) * 1024 * 1024);
}

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);
const intOf = (value: unknown, fallback: number) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
};

const UPLOAD_FIELDS =
  'id, user_id, lesson_id, filename, original_name, file_size, mime_type, chunk_size, total_chunks, uploaded_chunks, status, expires_at, object_key, object_upload_id, storage_backend';

/**
 * Upload egasi + huquq + holat — barcha yo‘llar (chunk va Oracle) shu
 * eshikdan o‘tadi. Javob qaytarilsa, davom etmang.
 */
async function loadOwnedUpload(userId: string, uploadId: string) {
  if (!uploadId) return { upload: null, bad: reply(400, { error: 'uploadId kerak' }) };
  const { data: rows, error } = await supabase
    .from('video_uploads')
    .select(UPLOAD_FIELDS)
    .eq('id', uploadId)
    .limit(1);
  const upload = (rows ?? [])[0] as VideoUploadRow | undefined;
  if (error || !upload) return { upload: null, bad: reply(404, { error: 'Upload topilmadi' }) };
  // Xavfsizlik: upload qatori JWT egasiga tegishli bo‘lishi shart — aks
  // holda birovning upload_id’sini bilgan har kim video qo‘sha olardi.
  if (upload.user_id !== userId) return { upload: null, bad: reply(403, { error: 'Bu upload sizga tegishli emas' }) };
  if (upload.status !== 'uploading') return { upload: null, bad: reply(409, { error: `Upload holati: ${upload.status}` }) };
  if (upload.expires_at && new Date(upload.expires_at).getTime() < Date.now()) {
    return { upload: null, bad: reply(410, { error: 'Upload muddati tugagan' }) };
  }
  if (!upload.lesson_id) {
    // Kurs hali saqlanmagan (qoralama) — fayl egasiga yoziladi, `video_files`
    // qatori keyin (dars yaratilganda) qo‘shiladi. Huquq: qator JWT egasiga
    // tegishli (yuqoridagi tekshiruv), boshqasi bu yo‘lga kira olmaydi.
    return { upload, bad: null };
  }
  const { data: canManage, error: manageError } = await supabase.rpc('can_manage_lesson', {
    p_lesson_id: upload.lesson_id,
    p_user_id: userId,
  });
  if (manageError) return { upload: null, bad: reply(500, { error: `Huquq tekshirilmadi: ${manageError.message}` }) };
  if (canManage !== true) return { upload: null, bad: reply(403, { error: 'Bu darsga video yuklash huquqi yo‘q' }) };
  return { upload, bad: null };
}

/** Multipart boshlangan qatorni qaytaradi; boshlanmagan bo‘sa `bad`. */
function requireObjectUpload(upload: VideoUploadRow) {
  if (!objectStore || !upload.object_key || !upload.object_upload_id) {
    return reply(409, { error: 'Upload Oracle yo‘lida boshlanmagan — avval „init“ so‘rang' });
  }
  return null;
}

async function handleInit(userId: string, uploadId: string) {
  const { upload, bad } = await loadOwnedUpload(userId, uploadId);
  if (!upload) return bad!;

  // Kalit sozlanmagan — mijoz eski (Supabase chunk) yo‘lida davom etadi.
  if (!objectStore) return reply(200, { backend: 'supabase' });

  // Takroriy «init» (sahifa yangilansa, sahifadan keyin qayta boshlansa)
  // ochiq multipartni QAYTA ochmaydi: S3 eski bo‘laklarni ko‘rmay qo‘yadi va
  // ular bucketda joy egallaydi. Holat yozilgan bo‘lsa shu multipart davom etadi.
  if (upload.storage_backend === 'oracle' && upload.object_key && upload.object_upload_id) {
    const parts = await signParts(
      objectStore,
      upload.object_key,
      upload.object_upload_id,
      upload.total_chunks,
      0,
      PART_URL_BATCH
    );
    return reply(200, {
      backend: 'oracle',
      uploadId: upload.id,
      objectKey: upload.object_key,
      partSize: upload.chunk_size ?? partSizeFor(upload.file_size),
      totalChunks: upload.total_chunks,
      expiresInSeconds: PART_URL_TTL,
      parts,
      resumed: true,
    });
  }

  const key = `videos/${upload.id}/${safeName(upload.original_name ?? upload.filename)}`;
  const partSize = partSizeFor(upload.file_size);
  const totalChunks = Math.max(1, Math.ceil(upload.file_size / partSize));
  const started = await createMultipartUpload(objectStore, key, upload.mime_type || 'video/mp4');
  if (!started.ok || !started.uploadId) {
    console.error(`video-upload ${upload.id} multipart boshlanmadi: ${started.error} ${started.text.slice(0, 300)}`);
    return reply(502, { error: 'Oracle multipart boshlanmadi', detail: started.error });
  }

  const { error: saveError } = await supabase
    .from('video_uploads')
    .update({
      object_key: key,
      object_upload_id: started.uploadId,
      storage_backend: 'oracle',
      chunk_size: partSize,
      total_chunks: totalChunks,
      updated_at: new Date().toISOString(),
    })
    .eq('id', upload.id);
  if (saveError) {
    // Holat yozilmisa bo‘laklar yetim qoladi — darhol bekor qilamiz.
    await abortMultipartUpload(objectStore, key, started.uploadId);
    return reply(500, { error: `Upload holati saqlanmadi: ${saveError.message}` });
  }

  const parts = await signParts(objectStore, key, started.uploadId, totalChunks, 0, PART_URL_BATCH);
  return reply(200, {
    backend: 'oracle',
    uploadId: upload.id,
    objectKey: key,
    partSize,
    totalChunks,
    expiresInSeconds: PART_URL_TTL,
    parts,
  });
}

/**
 * `[from, from+count)` bo‘lak indekslari uchun presigned PUT havolalari.
 * Havola bitta kalit + bitta partNumber’ga yozish huquqini beradi va 15
 * daqiqada tugaydi — faylning o‘zi bucketga ketadi, funksiyadan emas.
 */
async function signParts(
  config: NonNullable<typeof objectStore>,
  key: string,
  uploadId: string,
  totalChunks: number,
  from: number,
  count: number,
) {
  const start = clamp(from, 0, Math.max(0, totalChunks));
  const end = clamp(start + count, start, totalChunks);
  const out: Array<{ partNumber: number; url: string }> = [];
  for (let i = start; i < end; i++) {
    out.push({ partNumber: i + 1, url: await partUploadUrl(config, key, uploadId, i + 1, PART_URL_TTL) });
  }
  return out;
}

async function handleParts(userId: string, uploadId: string, body: Record<string, unknown>) {
  const { upload, bad } = await loadOwnedUpload(userId, uploadId);
  if (!upload) return bad!;
  const invalid = requireObjectUpload(upload);
  if (invalid) return invalid;
  const from = intOf(body.from, 0);
  const count = clamp(intOf(body.count, PART_URL_BATCH), 1, PART_URL_BATCH);
  const parts = await signParts(
    objectStore!,
    upload.object_key!,
    upload.object_upload_id!,
    upload.total_chunks,
    from,
    count,
  );
  return reply(200, { parts, totalChunks: upload.total_chunks, expiresInSeconds: PART_URL_TTL });
}

async function handleComplete(userId: string, uploadId: string, body: Record<string, unknown>) {
  const { upload, bad } = await loadOwnedUpload(userId, uploadId);
  if (!upload) return bad!;
  const invalid = requireObjectUpload(upload);
  if (invalid) return invalid;
  const config = objectStore!;
  const key = upload.object_key!;
  const multipartId = upload.object_upload_id!;

  // ETag ro‘yxatini brauzerdan OLMAYMIZ — S3 da belgini faqat bo‘lakni
  // yozuvchi oladi, mijozdan so‘rasak har qanday matn uydirilishi mumkin.
  const listed = await listParts(config, key, multipartId);
  if (!listed.ok) {
    await failUpload(upload.id, `ListParts: ${listed.error}`);
    return reply(502, { error: 'Bo‘laklar ro‘yxati olinmadi', detail: listed.error });
  }
  if (listed.parts.length < upload.total_chunks) {
    return reply(409, {
      error: 'Bo‘laklar yetishmaydi',
      uploadedParts: listed.parts.length,
      totalChunks: upload.total_chunks,
    });
  }

  const done = await completeMultipartUpload(config, key, multipartId, listed.parts);
  if (!done.ok) {
    await failUpload(upload.id, `CompleteMultipartUpload: ${done.error}`);
    return reply(502, { error: 'Yuklash yakunlanmadi', detail: done.error });
  }

  // Hajm: bucket’dagi haqiqiy qiymat asos (mijoz `file_size`’ni o‘zi yozgan).
  let storedSize = upload.file_size;
  const head = await headObject(config, key);
  if (head.ok) {
    const length = Number(head.headers.get('content-length'));
    if (Number.isFinite(length) && length > 0) storedSize = length;
  }

  const declaredDuration = Number(body.duration);
  const duration = Number.isFinite(declaredDuration) && declaredDuration > 0 ? Math.trunc(declaredDuration) : null;
  let videoFileId: string | null = null;
  if (upload.lesson_id) {
    const { data: videoFile, error: videoError } = await supabase
      .from('video_files')
      .insert({
        lesson_id: upload.lesson_id,
        upload_id: upload.id,
        original_filename: upload.original_name ?? upload.filename,
        original_size: storedSize,
        storage_path: key,
        storage_backend: 'oracle',
        duration,
        qualities: [],
        hls_playlist_path: null,
        processing_status: 'completed',
      })
      .select('id')
      .single();
    if (videoError || !videoFile) {
      await failUpload(upload.id, videoError?.message ?? 'video_files yozilmadi');
      return reply(500, { error: `Video yozuvi yaratilmadi: ${videoError?.message ?? 'javob boʻsh'}` });
    }
    videoFileId = videoFile.id;
  }

  await supabase
    .from('video_uploads')
    .update({
      status: 'completed',
      upload_progress: 100,
      storage_path: key,
      completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', upload.id);

  // Dars bog‘lanmagan bo‘lsa `video_files` qatori YARATILMAYDI — yo‘l
  // `video_uploads`da qoladi va dars qatori saqlanganda biriktiriladi.
  return reply(200, {
    success: true,
    uploadId: upload.id,
    videoFileId,
    needsLesson: !upload.lesson_id,
    storagePath: key,
    backend: 'oracle',
  });
}

async function handleAbort(userId: string, uploadId: string) {
  const { upload, bad } = await loadOwnedUpload(userId, uploadId);
  if (!upload) return bad!;
  if (objectStore && upload.object_key && upload.object_upload_id) {
    // Bucket’da bo‘laklar qolib ketmasin (ular hisobga kiradi).
    await abortMultipartUpload(objectStore, upload.object_key, upload.object_upload_id);
  }
  await supabase
    .from('video_uploads')
    .update({ status: 'cancelled', updated_at: new Date().toISOString() })
    .eq('id', upload.id);
  return reply(200, { success: true, uploadId: upload.id });
}

async function handleJson(userId: string, req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return reply(400, { error: 'JSON kutildi' });
  }
  const uploadId = String(body.uploadId ?? '');
  switch (String(body.action ?? '')) {
    case 'init':
      return handleInit(userId, uploadId);
    case 'parts':
      return handleParts(userId, uploadId, body);
    case 'complete':
      return handleComplete(userId, uploadId, body);
    case 'abort':
      return handleAbort(userId, uploadId);
    default:
      return reply(400, { error: 'action: init | parts | complete | abort' });
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders });

  const authHeader = req.headers.get('Authorization');
  const token = authHeader?.replace(/^Bearer\s+/i, '').trim();
  if (!token) return reply(401, { error: 'Token kerak' });

  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  const userId = userError ? null : userData?.user?.id ?? null;
  if (!userId) return reply(401, { error: 'Sessiya yaroqsiz' });

  // JSON = Oracle multipart boshqaruvi (init/parts/complete/abort);
  // multipart/form-data = chunk yuborish (Supabase yo‘li).
  if ((req.headers.get('content-type') ?? '').includes('application/json')) {
    return handleJson(userId, req);
  }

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
    const { upload, bad } = await loadOwnedUpload(userId, uploadId);
    if (!upload) return bad!;

    // Oracle yo‘liga boshlangan upload chunklarni qabul qilmaydi: bo‘laklar
    // to‘g‘ridan-to‘g‘ri bucketga ketadi, xotiraga yig‘ish esa keraksiz.
    if (upload.storage_backend === 'oracle') {
      return reply(409, { error: 'Bu upload Oracle’ga ulangan — chunk yubormang („parts“/„complete“ so‘rang)' });
    }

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

    // Mijoz uzaytmani fayl dekodери orqali O‘LCHAYDI (o‘lchanmasa 0 → null).
    const declaredDuration = Number(form.get('duration'));
    const duration = Number.isFinite(declaredDuration) && declaredDuration > 0 ? Math.trunc(declaredDuration) : null;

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
    let chunkVideoFileId: string | null = null;
    if (upload.lesson_id) {
      const { data: videoFile, error: videoError } = await supabase
        .from('video_files')
        .insert({
          lesson_id: upload.lesson_id,
          upload_id: uploadId,
          original_filename: upload.original_name ?? upload.filename,
          original_size: upload.file_size,
          storage_path: finalPath,
          storage_backend: 'supabase',
          duration,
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
      chunkVideoFileId = videoFile.id;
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
      videoFileId: chunkVideoFileId,
      needsLesson: !upload.lesson_id,
      storagePath: finalPath,
      uploadedChunks: totalChunks,
      totalChunks,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return reply(500, { error: 'Server xatosi' });
  }
});
