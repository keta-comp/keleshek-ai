import { supabase, isSupabaseConfigured, backendUrl, backendKey } from './supabase';

/**
 * Kurs videosini serverga yuklash — `video-upload` Edge Function’i orqali.
 *
 * Nima uchun `supabase.storage.upload()` emas:
 *  • brauzerdan to‘g‘ridan-to‘g‘ri yuklangan fayl 50 MB’dan oshmaydi
 *    (Supabase Free), chunk yo‘li esa shu cheklovni aylanib o‘tadi;
 *  • `VIDEO_PROVIDER=oracle` bo‘lganda fayl Oracle (S3-uyg‘un) bucketiga
 *    multipart bilan ketadi — bo‘laklar to‘g‘ridan-to‘g‘ri bucketga yoziladi,
 *    funksiya faqat kalitlarni imzolaydi. Qaysi manba ishlatilganini
 *    `video_files.storage_backend` saqlaydi (`video-playback` shu ustun
 *    bo‘yicha havola beradi).
 *
 * Yuklashdan oldin `video_uploads` qatori kerak: funksiya uni egasi (JWT) va
 * dars huquqi (`can_manage_lesson`) bo‘yicha tekshiradi. Kurs hali saqlanmagan
 * bo‘lsa `lessonId` null qoladi — funksiya shunda `video_files` YARATMAYDI,
 * yo‘lni qaytaradi, dars qatorini esa `teacherCourseStore` keyin yozadi.
 */

export type VideoBackend = 'supabase' | 'oracle';

export interface UploadedVideo {
  /** bucketdagi obyekt kaliti (`video_files.storage_path`). */
  path: string;
  filename: string;
  sizeBytes: number;
  backend: VideoBackend;
  /** faylning o‘lchangan uzaytmasi (soniya); o‘lchanmasa 0. */
  durationSec: number;
  uploadId: string;
  /** dars allaqachon serverda bo‘lsa funksiya `video_files` qatorini yaratdi. */
  videoFileId: string | null;
}

export interface VideoUploadProgress {
  stage: 'probing' | 'starting' | 'uploading' | 'finishing';
  uploadedBytes: number;
  totalBytes: number;
  percent: number;
}

/** Xabar kaliti — UI`da `t()` orqali tarjima qilinadi (holatda tarjimlanmaydi). */
export class VideoUploadError extends Error {
  readonly key: string;
  constructor(key: string, detail?: string) {
    super(detail ? `${key} (${detail})` : key);
    this.key = key;
  }
}

const CHUNK_BYTES = 10 * 1024 * 1024;
const PART_BATCH = 12;

async function accessToken(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new VideoUploadError('Bu amal uchun tizimga kirish kerak.');
  return token;
}

/** Edge Function’ga JSON so‘rov (`functions.invoke` FormData yubora olmaydi). */
async function call(action: string, payload: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
  const token = await accessToken();
  const res = await fetch(`${backendUrl}/functions/v1/video-upload`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      apikey: backendKey,
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action, ...payload }),
  });
  const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok) {
    throw new VideoUploadError("Video yuklab bo'lmadi. Fayl formati yoki hajmini tekshirib, qayta urinib ko'ring.",
      String(body?.error ?? body?.detail ?? res.status));
  }
  return body ?? {};
}

/**
 * Fayl uzaytmasi: video dekodери orqali O‘LCHANADI. Ixtiyoriy — o‘lchanmasa
 * 0 qaytadi va dars «davomiyligi nomaʼlum» holatida qoladi (raqam uydurilmaydi).
 */
async function probeDuration(file: File, signal?: AbortSignal): Promise<number> {
  const url = URL.createObjectURL(file);
  try {
    return await new Promise<number>(resolve => {
      const video = document.createElement('video');
      const timer = window.setTimeout(() => finish(0), 15_000);
      const cleanup = () => {
        window.clearTimeout(timer);
        video.removeAttribute('src');
        video.load();
      };
      const finish = (value: number) => { cleanup(); resolve(value); };
      video.preload = 'metadata';
      video.onloadedmetadata = () => {
        const seconds = Number(video.duration);
        finish(Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds) : 0);
      };
      video.onerror = () => finish(0);
      signal?.addEventListener('abort', () => finish(0), { once: true });
      video.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Oracle bo‘laklari — presigned PUT; bir partiya tugasa keyini so‘raymiz. */
async function uploadOracleParts(opts: {
  uploadId: string;
  file: File;
  partSize: number;
  totalChunks: number;
  firstParts: Array<{ partNumber: number; url: string }>;
  onProgress?: (p: VideoUploadProgress) => void;
  signal?: AbortSignal;
}): Promise<number> {
  const { uploadId, file, partSize, totalChunks, onProgress, signal } = opts;
  let queue = opts.firstParts ?? [];
  let nextIndex = 0;
  let uploadedBytes = 0;
  while (nextIndex < totalChunks) {
    if (signal?.aborted) throw new VideoUploadError("Yuklash bekor qilindi.");
    if (!queue.length) {
      const res = await call('parts', { uploadId, from: nextIndex, count: PART_BATCH });
      queue = (res.parts as Array<{ partNumber: number; url: string }>) ?? [];
      if (!queue.length) throw new VideoUploadError("Video yuklab bo'lmadi. Fayl formati yoki hajmini tekshirib, qayta urinib ko'ring.", 'parts');
    }
    const batch = queue.splice(0, PART_BATCH);
    await Promise.all(batch.map(async part => {
      const start = (part.partNumber - 1) * partSize;
      const blob = file.slice(start, Math.min(start + partSize, file.size));
      const res = await fetch(part.url, { method: 'PUT', body: blob, signal });
      if (!res.ok) throw new VideoUploadError("Video yuklab bo'lmadi. Fayl formati yoki hajmini tekshirib, qayta urinib ko'ring.", `bo'lak ${part.partNumber}: ${res.status}`);
    }));
    nextIndex += batch.length;
    uploadedBytes = Math.min(nextIndex * partSize, file.size);
    onProgress?.({
      stage: 'uploading',
      uploadedBytes,
      totalBytes: file.size,
      percent: Math.round((uploadedBytes / Math.max(1, file.size)) * 100),
    });
  }
  return uploadedBytes;
}

/** Supabase yo‘li: 10 MB chunklar, funksiya xotirada yig‘adi. */
async function uploadSupabaseChunks(opts: {
  uploadId: string;
  file: File;
  totalChunks: number;
  durationSec: number;
  onProgress?: (p: VideoUploadProgress) => void;
  signal?: AbortSignal;
}): Promise<Record<string, unknown>> {
  const { uploadId, file, totalChunks, durationSec, onProgress, signal } = opts;
  const token = await accessToken();
  let last: Record<string, unknown> = {};
  for (let i = 0; i < totalChunks; i++) {
    if (signal?.aborted) throw new VideoUploadError("Yuklash bekor qilindi.");
    const form = new FormData();
    form.set('uploadId', uploadId);
    form.set('chunkIndex', String(i));
    form.set('totalChunks', String(totalChunks));
    form.set('fileName', file.name);
    form.set('duration', String(durationSec || 0));
    form.set('chunk', file.slice(i * CHUNK_BYTES, Math.min((i + 1) * CHUNK_BYTES, file.size)), file.name);
    const res = await fetch(`${backendUrl}/functions/v1/video-upload`, {
      method: 'POST',
      headers: { apikey: backendKey, authorization: `Bearer ${token}` },
      body: form,
      signal,
    });
    const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!res.ok) {
      throw new VideoUploadError("Video yuklab bo'lmadi. Fayl formati yoki hajmini tekshirib, qayta urinib ko'ring.",
        String(body?.error ?? res.status));
    }
    last = body ?? {};
    const uploadedBytes = Math.min((i + 1) * CHUNK_BYTES, file.size);
    onProgress?.({
      stage: 'uploading',
      uploadedBytes,
      totalBytes: file.size,
      percent: Math.round((uploadedBytes / Math.max(1, file.size)) * 100),
    });
  }
  return last;
}

export async function uploadLessonVideo(opts: {
  file: File;
  lessonId?: string | null;
  onProgress?: (p: VideoUploadProgress) => void;
  signal?: AbortSignal;
}): Promise<UploadedVideo> {
  if (!isSupabaseConfigured) throw new VideoUploadError("Video faylni yuklab bo'lmadi — URL'ini qo'lda kiriting.");
  const { file, lessonId = null, onProgress, signal } = opts;

  onProgress?.({ stage: 'probing', uploadedBytes: 0, totalBytes: file.size, percent: 0 });
  const durationSec = await probeDuration(file, signal);

  const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_BYTES));
  const { data: row, error: insertError } = await supabase
    .from('video_uploads')
    .insert({
      lesson_id: lessonId,
      filename: `${crypto.randomUUID()}_${file.name.replace(/[^\w.-]/g, '_')}`.slice(0, 200),
      original_name: file.name,
      file_size: file.size,
      mime_type: file.type || 'video/mp4',
      chunk_size: CHUNK_BYTES,
      total_chunks: totalChunks,
      status: 'uploading',
    })
    .select('id')
    .single();
  if (insertError || !row) {
    throw new VideoUploadError('Upload yaratishda xatolik yuz berdi.', insertError?.message);
  }
  const uploadId = row.id as string;

  // `abort` funksiyaning o‘zi holatni „cancelled“ qiladi va Oracle
  // multipart bo‘laklarini bucketdan olib tashlaydi.
  const abortBestEffort = async () => {
    await call('abort', { uploadId }).catch(() => null);
  };

  try {
    onProgress?.({ stage: 'starting', uploadedBytes: 0, totalBytes: file.size, percent: 0 });
    const init = await call('init', { uploadId });
    const backend = init.backend === 'oracle' ? 'oracle' : 'supabase';
    let uploadedBytes = 0;
    let path: string;
    let videoFileId: string | null = null;

    if (backend === 'oracle') {
      const partSize = Number(init.partSize ?? 0);
      const chunks = Number(init.totalChunks ?? 0);
      if (!partSize || !chunks) throw new VideoUploadError("Video yuklab bo'lmadi. Fayl formati yoki hajmini tekshirib, qayta urinib ko'ring.", 'partSize');
      uploadedBytes = await uploadOracleParts({
        uploadId,
        file,
        partSize,
        totalChunks: chunks,
        firstParts: (init.parts as Array<{ partNumber: number; url: string }>) ?? [],
        onProgress,
        signal,
      });
      onProgress?.({ stage: 'finishing', uploadedBytes, totalBytes: file.size, percent: 100 });
      const done = await call('complete', { uploadId, duration: durationSec });
      path = String(done.storagePath ?? '');
      videoFileId = done.videoFileId ? String(done.videoFileId) : null;
      if (!path) throw new VideoUploadError("Yuklash yakunlanmadi.");
    } else {
      const done = await uploadSupabaseChunks({
        uploadId,
        file,
        totalChunks,
        durationSec,
        onProgress,
        signal,
      });
      path = String(done.storagePath ?? `videos/${uploadId}/${file.name}`);
      videoFileId = done.videoFileId ? String(done.videoFileId) : null;
      onProgress?.({ stage: 'finishing', uploadedBytes: file.size, totalBytes: file.size, percent: 100 });
    }

    return {
      path,
      filename: file.name,
      sizeBytes: file.size,
      backend,
      durationSec,
      uploadId,
      videoFileId,
    };
  } catch (error) {
    await abortBestEffort();
    if (error instanceof VideoUploadError) throw error;
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new VideoUploadError('Yuklash bekor qilindi.');
    }
    throw new VideoUploadError("Video yuklab bo'lmadi. Fayl formati yoki hajmini tekshirib, qayta urinib ko'ring.", String(error));
  }
}
