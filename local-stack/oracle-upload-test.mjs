/**
 * KURS VIDEOSI — Oracle (S3-uyg‘un) yuklash oqimini uchdan-uchga sinaydi.
 *
 * Ikkita faza, ikkita ALOHIDA jarayonda ishga tushadi: `video-upload` va
 * `video-playback` sozlamani MODÜL darajasida o‘qiydi
 * (`const objectStore = objectStoreConfig(Deno.env)`), shuning uchun bir
 * ishlayotgan process’da muhitni o‘zgartirish funksiya ko‘rinmaydi.
 *
 *   node local-stack/oracle-upload-test.mjs supabase   — eski chunk yo‘li (regressiya)
 *   node local-stack/oracle-upload-test.mjs oracle     — OCI multipart (init/parts/complete/abort)
 *   npm run db:oracle:test                             — ikkalasi ketma-ket
 *
 * Bu sinov haqiqiy edge kodini yurgizadi (`local-stack/functions.mjs`), bucket
 * o‘rnida esa S3 javoblarini taqlid qiluvchi mahalliy server. Imzoning AWS/OCI
 * tomonidan haqiqatan QABUL qilinishi bu yerda emas — uni
 * `npm run verify:oracle` botocore etaloni bilan tekshiradi.
 *
 * Jonli bazaga TEGMAYDI: `local-stack/pgdata` NUSXASIDA ishlaydi (AGENTS.md).
 */
const PHASE = String(process.argv[2] ?? 'oracle').toLowerCase();
if (PHASE !== 'oracle' && PHASE !== 'supabase') {
  console.error(`faza nomaʼlum: ${PHASE} — „oracle“ yoki „supabase“ yozing`);
  process.exit(2);
}
process.env.KELESHEK_PGDATA ??= `local-stack/pgdata-oracle-${PHASE}`;
const PORT = Number(process.env.KELESHEK_ORACLE_PORT ?? (PHASE === 'oracle' ? 54396 : 54397));
const BUCKET = 'keleshek-videos';

import { cpSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';

if (!existsSync(process.env.KELESHEK_PGDATA)) {
  const src = 'local-stack/pgdata';
  if (!existsSync(src)) {
    console.error(`${src} topilmadi — avval lokal bazani quring (npm run db:up).`);
    process.exit(1);
  }
  console.log(`Baza nusxasi: ${src} → ${process.env.KELESHEK_PGDATA}`);
  cpSync(src, process.env.KELESHEK_PGDATA, { recursive: true });
}

const results = [];
let group = '';
const sec = name => { group = name; };
const show = v => (typeof v === 'string' ? v : JSON.stringify(v));
const check = (name, cond, detail = '') => {
  results.push([cond ? 'ok' : 'FAIL', `${group} · ${name}`, show(detail ?? '').slice(0, 240)]);
  return !!cond;
};

/* ------------------------------------------------------- soxta S3 (OCI emulatori) */
/**
 * Faqat ShU yo‘nalishlarni biladi: CreateMultipartUpload, PUT bo‘lak,
 * ListParts, Complete, Abort, GET/HEAD obyekt. Imzoni qayta hisoblamaydi
 * (etalon — verify:oracle), lekin imzosiz so‘rovni rad etadi va bo‘laklar
 * tartibi/ETag mosligini S3 kabi tekshiradi.
 */
function createFakeS3() {
  const uploads = new Map();
  const objects = new Map();
  const seen = [];
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const key = decodeURIComponent(url.pathname.replace(`/${BUCKET}/`, ''));
    const signed = !!req.headers.authorization || url.searchParams.has('X-Amz-Signature');
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      const body = Buffer.concat(chunks);
      seen.push({ method: req.method, path: url.pathname, search: url.search, bytes: body.length, signed });
      const xml = (status, text) => {
        res.writeHead(status, { 'content-type': 'application/xml' });
        res.end(text);
      };
      const fail = (code, message) =>
        xml(403, `<Error><Code>${code}</Code><Message>${message}</Message><RequestId>f1</RequestId></Error>`);
      if (!signed) return fail('AccessDenied', 'imzo topilmadi');

      const id = url.searchParams.get('uploadId');
      const store = uploads.get(id);

      if (req.method === 'POST' && url.searchParams.has('uploads')) {
        const uploadId = `UP-${uploads.size + 1}`;
        uploads.set(uploadId, { key, parts: new Map(), completed: false });
        return xml(200, `<InitiateMultipartUploadResult><Bucket>${BUCKET}</Bucket><Key>${key}</Key><UploadId>${uploadId}</UploadId></InitiateMultipartUploadResult>`);
      }
      if (req.method === 'PUT' && url.searchParams.has('partNumber')) {
        if (!store) return fail('NoSuchUpload', 'multipart yo‘q');
        const n = Number(url.searchParams.get('partNumber'));
        const etag = `"${createHash('md5').update(body).digest('hex')}"`;
        store.parts.set(n, { etag, size: body.length, body });
        res.writeHead(200, { etag });
        return res.end();
      }
      if (req.method === 'GET' && store && url.searchParams.has('uploadId')) {
        const max = Number(url.searchParams.get('max-parts') || '1000');
        const marker = Number(url.searchParams.get('part-number-marker') || '0');
        const all = [...store.parts.entries()].filter(([n]) => n > marker).sort((a, b) => a[0] - b[0]);
        const page = all.slice(0, max);
        const more = all.length > page.length;
        return xml(200,
          `<ListPartsResult><Bucket>${BUCKET}</Bucket><Key>${store.key}</Key><UploadId>${id}</UploadId>` +
          `<MaxParts>${max}</MaxParts><IsTruncated>${more}</IsTruncated>` +
          (more ? `<NextPartNumberMarker>${page.at(-1)[0]}</NextPartNumberMarker>` : '') +
          page.map(([n, p]) => `<Part><PartNumber>${n}</PartNumber><ETag>${p.etag}</ETag><Size>${p.size}</Size></Part>`).join('') +
          `</ListPartsResult>`);
      }
      if (req.method === 'POST' && store) {
        const wanted = [...body.toString('utf8').matchAll(/<PartNumber>(\d+)<\/PartNumber>\s*<ETag>([^<]*)<\/ETag>/g)]
          .map(m => [Number(m[1]), m[2].replace(/&quot;/g, '"').replace(/&amp;/g, '&')]);
        const order = wanted.map(([n]) => n);
        if (String(order) !== String([...order].sort((a, b) => a - b))) return fail('InvalidPartOrder', 'PartNumber tartibsiz');
        for (const [n, etag] of wanted) {
          if (store.parts.get(n)?.etag !== etag) return fail('InvalidPart', `${n}-bo‘lak ETag’i mos emas`);
        }
        objects.set(store.key, Buffer.concat(wanted.map(([n]) => store.parts.get(n).body)));
        store.completed = true;
        uploads.delete(id);
        return xml(200, `<CompleteMultipartUploadResult><Location>http://127.0.0.1/${BUCKET}/${store.key}</Location><Key>${store.key}</Key></CompleteMultipartUploadResult>`);
      }
      if (req.method === 'DELETE' && store) {
        uploads.delete(id);
        res.writeHead(204);
        return res.end();
      }
      if (req.method === 'GET' && objects.has(key)) {
        const buf = objects.get(key);
        res.writeHead(200, { 'content-length': String(buf.length), 'content-type': 'video/mp4' });
        return res.end(buf);
      }
      if (req.method === 'HEAD' && objects.has(key)) {
        res.writeHead(200, { 'content-length': String(objects.get(key).length), 'content-type': 'video/mp4' });
        return res.end();
      }
      return fail('NoSuchKey', `${req.method} ${url.pathname} — bucketda yo‘q`);
    });
  });
  return {
    server,
    listen: () => new Promise(r => server.listen(0, '127.0.0.1', r)),
    port: () => server.address().port,
    keys: () => [...objects.keys()],
    object: k => objects.get(k) ?? null,
    openUploads: () => [...uploads.values()].filter(u => !u.completed).length,
    partsOf: k => {
      const up = [...uploads.values()].find(u => u.key === k);
      return up ? up.parts.size : 0;
    },
    requests: () => seen,
    unsigned: () => seen.filter(s => !s.signed).length,
    close: () => new Promise(r => server.close(r)),
  };
}

let s3 = null;
if (PHASE === 'oracle') {
  s3 = createFakeS3();
  await s3.listen();
  process.env.VIDEO_PROVIDER = 'oracle';
  process.env.OBJECT_ENDPOINT = `http://127.0.0.1:${s3.port()}`;
  process.env.OBJECT_REGION = 'eu-frankfurt-1';
  process.env.OBJECT_BUCKET = BUCKET;
  process.env.OBJECT_ACCESS_KEY_ID = 'AKIAORACLETEST';
  process.env.OBJECT_SECRET_ACCESS_KEY = 'oracle-test-secret';
}

const { startStack } = await import('./server.mjs');
const running = await startStack({ port: PORT, quiet: true });
const BASE = `http://127.0.0.1:${PORT}`;
const ANON = running.secret.anonKey;
const { createClient } = await import('@supabase/supabase-js');
const service = createClient(BASE, running.secret.serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false, storageKey: `keleshek-oracle-${PHASE}` },
});
const sql = async (text, params = []) => (await running.stack.query(text, params))?.rows ?? [];

async function fn(name, token, body, form) {
  const res = await fetch(`${BASE}/functions/v1/${name}`, {
    method: 'POST',
    headers: {
      apikey: ANON,
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(form ? {} : { 'content-type': 'application/json' }),
    },
    body: form ?? JSON.stringify(body ?? {}),
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}

const madeUsers = [];
const madeCourses = [];
async function newUser(label, role = 'student') {
  const email = `oracle-${PHASE}-${label}-${Date.now()}-${Math.floor(Math.random() * 1e4)}@example.uz`;
  const res = await fetch(`${BASE}/auth/v1/signup`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: ANON },
    body: JSON.stringify({ email, password: 'Test-12345-parol', data: { full_name: `Oracle test ${label}` } }),
  });
  const created = await res.json();
  const token = created.session?.access_token ?? created.access_token;
  const id = created.session?.user?.id ?? created.user?.id ?? created.id;
  if (!token) throw new Error(`signup(${label}): ${JSON.stringify(created).slice(0, 160)}`);
  await sql('UPDATE public.profiles SET role = $2 WHERE id = $1', [id, role]);
  madeUsers.push(id);
  return { token, id };
}

/** Kurs → modul → bitta video dars + darsga yozilgan `video_files` qatori. */
async function fixtureCourse(teacherId) {
  const course = (await service.from('courses').insert({
    teacher_id: teacherId, title: `Oracle ${PHASE} kursi`, description: 'Test', category: 'Dasturlash',
    price: 0, is_free: true, status: 'published', moderation_status: 'approved',
  }).select('id').single()).data ?? (() => { throw new Error('courses insert: ' + JSON.stringify(course)); })();
  madeCourses.push(course.id);
  const mod = (await service.from('course_modules').insert({ course_id: course.id, title: '1-modul', order_index: 1 })
    .select('id').single()).data;
  const lesson = (await service.from('lessons').insert({
    module_id: mod.id, title: 'Video dars', content_type: 'video', order_index: 1,
  }).select('id').single()).data;
  const enrol = await sql(
    `INSERT INTO public.enrollments (user_id, course_id) VALUES ($1,$2) ON CONFLICT DO NOTHING RETURNING id`,
    [teacherId, course.id]
  ).catch(() => []);
  return { courseId: course.id, lessonId: lesson.id, enrol: enrol.length };
}

const uploadRow = async (userId, args) => {
  const r = await service.from('video_uploads').insert({ ...args, user_id: userId }).select('id').single();
  if (r.error) throw new Error(`video_uploads: ${r.error.code} ${r.error.message}`);
  return r.data;
};

/* ====================================================================== SINOV */
try {
  const teacher = await newUser('teacher', 'teacher');
  const other = await newUser('boshqa');
  const { courseId, lessonId } = await fixtureCourse(teacher.id);

  const guard = await sql("select exists(select 1 from pg_proc where proname = 'can_manage_lesson') as ok");
  if (!check('muhit: can_manage_lesson mavjud', guard[0]?.ok === true)) throw new Error('bazada huquq funksiyasi yo‘q');
  check(`muhit: VIDEO_PROVIDER=${process.env.VIDEO_PROVIDER ?? '(sozlanmagan)'}`, true);

  const MB = 1024 * 1024;

  if (PHASE === 'oracle') {
    /* ---------------------------------------------------- OCI multipart oqimi */
    sec('1. init — Oracle multipart boshlanadi');
    const size = 11 * MB;
    const up = await uploadRow(teacher.id, {
      lesson_id: lessonId, filename: `${Date.now()}_dars 01 (birinchi).mp4`,
      original_name: 'dars 01 (birinchi).mp4', file_size: size, mime_type: 'video/mp4',
      chunk_size: 10 * MB, total_chunks: 2, status: 'uploading',
    });
    const init = await fn('video-upload', teacher.token, { action: 'init', uploadId: up.id });
    check('init javobi „oracle“', init.body?.backend === 'oracle', JSON.stringify(init.body).slice(0, 160));
    const key = init.body?.objectKey ?? '';
    check('kalit videos/<uploadId>/… va nomi tozalandi', key.startsWith(`videos/${up.id}/`) && !/[\\/:*?"<>|]/.test(key.slice(`videos/${up.id}/`.length)), key);
    check('bo‘lak hajmi 5 MB, sana 3 bo‘lak', init.body?.partSize === 5 * MB && init.body?.totalChunks === 3,
      `${init.body?.partSize}/${init.body?.totalChunks}`);
    check('birinchi partiya havolalari (12 gacha) berildi', (init.body?.parts ?? []).length === 3
      && init.body.parts.every(p => p.url.includes('X-Amz-Signature=') && p.url.includes('partNumber=')),
      JSON.stringify(init.body?.parts?.[0]?.url ?? '').slice(0, 120));
    check('partNumber 1 dan boshlanadi', init.body?.parts?.map(p => p.partNumber).join(',') === '1,2,3',
      init.body?.parts?.map(p => p.partNumber).join(','));
    const saved = (await service.from('video_uploads').select('*').eq('id', up.id).single()).data;
    check('upload holatiga object_key/upload_id/storage_backend yozildi',
      saved?.object_key === key && !!saved?.object_upload_id && saved?.storage_backend === 'oracle',
      `${saved?.storage_backend}/${saved?.object_upload_id}`);
    check('total_chunks bazada qayta hisoblandi (mijoz 2 degan edi)', saved?.total_chunks === 3, String(saved?.total_chunks));
    check('bucketda multipart ochildi', s3.openUploads() === 1, String(s3.openUploads()));

    sec('2. init takrorlansa yetim bo‘lak qolmaydi');
    const init2 = await fn('video-upload', teacher.token, { action: 'init', uploadId: up.id });
    check('takroriy init qayta ochmaydi (upload_id saqlanadi)',
      init2.body?.backend === 'oracle' && s3.openUploads() === 1 &&
      (await service.from('video_uploads').select('object_upload_id').eq('id', up.id).single()).data.object_upload_id
        === saved.object_upload_id,
      `ochiq=${s3.openUploads()}`);

    sec('3. bo‘laklar to‘g‘ridan-to‘g‘ri bucketga yoziladi');
    const partsData = [Buffer.alloc(5 * MB, 'a'), Buffer.alloc(5 * MB, 'b'), Buffer.alloc(1 * MB, 'c')];
    let putOk = true;
    for (let i = 0; i < init.body.parts.length; i++) {
      const r = await fetch(init.body.parts[i].url, { method: 'PUT', body: partsData[i] });
      if (!r.ok || !r.headers.get('etag')) putOk = false;
    }
    check('uch bo‘lak ham qabul bo‘ldi (ETag bilan)', putOk, String(s3.partsOf(key)));
    const extra = await fn('video-upload', teacher.token, { action: 'parts', uploadId: up.id, from: 0, count: 12 });
    check('“parts” qayta imzolangan havola beradi', (extra.body?.parts ?? []).length === 3
      && extra.body.totalChunks === 3 && extra.body.expiresInSeconds === 900
      && extra.body.parts.every(p => p.url.includes(`uploadId=${encodeURIComponent(saved.object_upload_id)}`)),
      JSON.stringify(extra.body?.parts?.length));
    const past = await fn('video-upload', teacher.token, { action: 'parts', uploadId: up.id, from: 9, count: 12 });
    check('chegaradan tashqarida “parts” bo‘sh ro‘yxat qaytaradi',
      (past.body?.parts ?? []).length === 0, JSON.stringify(past.body).slice(0, 100));

    sec('4. ruxsat eshiklari');
    check('begona foydalanuvchi „complete“ qila olmaydi',
      (await fn('video-upload', other.token, { action: 'complete', uploadId: up.id })).status === 403);
    check('token siz so‘rov 401', (await fn('video-upload', null, { action: 'init', uploadId: up.id })).status === 401);
    const form = new FormData();
    form.set('uploadId', up.id);
    form.set('chunkIndex', '0');
    form.set('chunk', new File([Buffer.alloc(1024)], 'x.bin', { type: 'video/mp4' }));
    const chunkTry = await fn('video-upload', teacher.token, null, form);
    check('Oracle upload’iga chunk yuborsa 409', chunkTry.status === 409, JSON.stringify(chunkTry.body).slice(0, 120));

    sec('5. complete — bucketdakini birlashtiradi');
    const done = await fn('video-upload', teacher.token, { action: 'complete', uploadId: up.id, duration: 137 });
    check('complete muvaffaqiyatli', done.body?.success === true && !!done.body?.videoFileId, JSON.stringify(done.body).slice(0, 200));
    const stored = s3.object(key);
    check('bucketda bitta obyekt, hajmi va mazmuni to‘g‘ri',
      s3.keys().length === 1 && stored?.length === size &&
      createHash('sha256').update(Buffer.concat(partsData)).digest('hex') === createHash('sha256').update(stored).digest('hex'),
      `${stored?.length}/${size}`);
    check('multipart yopilgan (bo‘lak qolmadi)', s3.openUploads() === 0, String(s3.openUploads()));
    const vf = (await service.from('video_files').select('*').eq('id', done.body.videoFileId).single()).data;
    check('video_files.storage_backend = oracle', vf?.storage_backend === 'oracle', String(vf?.storage_backend));
    check('video_files.storage_path = obyekt kaliti', vf?.storage_path === key, String(vf?.storage_path));
    check('hajm bucket’dagi asl qiymatdan olindi', Number(vf?.original_size) === size, String(vf?.original_size));
    check('duration saqlandi', vf?.duration === 137, String(vf?.duration));
    const upRow = (await service.from('video_uploads').select('status, upload_progress').eq('id', up.id).single()).data;
    check('upload „completed“ 100%', upRow?.status === 'completed' && Number(upRow?.upload_progress) === 100,
      `${upRow?.status}/${upRow?.upload_progress}`);

    sec('6. playback — Oracle’dan presigned havola');
    const play = await fn('video-playback', teacher.token, { action: 'init_session', lessonId });
    const su = String(play.body?.signedUrl ?? '');
    check('init_session 200', play.status === 200 && !!su, JSON.stringify(play.body).slice(0, 160));
    check('havola Oracle hostida va imzoli',
      su.startsWith(`http://127.0.0.1:${s3.port()}/`) && /[?&]X-Amz-Signature=/.test(su) && /[?&]X-Amz-Expires=3600/.test(su),
      su.slice(0, 110));
    const fetched = await fetch(su);
    const got = Buffer.from(await fetched.arrayBuffer());
    check('pleyer faylni shu havoladan oladi', fetched.status === 200 && got.length === size, `${fetched.status}/${got.length}`);
    const seg = await fn('video-playback', teacher.token, { action: 'get_signed_url', sessionToken: play.body.sessionToken });
    check('get_signed_url ham Oracle’dan (10 daqiqa)',
      String(seg.body?.signedUrl ?? '').includes(`X-Amz-Signature=`) && String(seg.body?.signedUrl ?? '').includes('X-Amz-Expires=600'),
      String(seg.body?.signedUrl).slice(0, 90));
    const suRows = (await service.from('video_signed_urls').select('file_path').eq('video_file_id', vf.id)).data ?? [];
    check('video_signed_urlsga yo‘l yozildi', suRows.some(r => r.file_path === key), JSON.stringify(suRows).slice(0, 120));

    sec('7. abort — bucketda iz qoldirmaydi');
    const up2 = await uploadRow(teacher.id, {
      lesson_id: lessonId, filename: 'bekor.mp4', file_size: 12 * MB, mime_type: 'video/mp4',
      chunk_size: 5 * MB, total_chunks: 3, status: 'uploading',
    });
    const i2 = await fn('video-upload', teacher.token, { action: 'init', uploadId: up2.id });
    await fetch(i2.body.parts[0].url, { method: 'PUT', body: Buffer.alloc(5 * MB, 'z') });
    const ab = await fn('video-upload', teacher.token, { action: 'abort', uploadId: up2.id });
    check('abort 200 + holat „cancelled“', ab.body?.success === true
      && (await service.from('video_uploads').select('status').eq('id', up2.id).single()).data.status === 'cancelled',
      JSON.stringify(ab.body).slice(0, 120));
    check('bucketda ochiq multipart yoki yangi obyekt yo‘q',
      s3.openUploads() === 0 && s3.keys().length === 1, `ochiq=${s3.openUploads()} keys=${s3.keys().length}`);

    sec('8. xavfsizlik / gigiyena');
    check('barcha bucket so‘rovlari imzoli (anon so‘rov yo‘q)', s3.unsigned() === 0, String(s3.unsigned()));
    const leaked = JSON.stringify(await (await fetch(`${BASE}/rest/v1/video_files?select=*&id=eq.${vf.id}`, {
      headers: { apikey: ANON, authorization: `Bearer ${ANON}` },
    }).then(r => r.json()).catch(() => [])));
    check('anon kalit Oracle fayliga kira olmaydi (RLS)', !leaked.includes(key), leaked.slice(0, 120));
    check('mijoz javobida maxfiy kalit yo‘q',
      !JSON.stringify(init.body).includes('oracle-test-secret') && !su.includes('oracle-test-secret'));

    sec('9. qoralama kurs — dars bo‘lmasa ham fayl bucketga yoziladi');
    const draft = await uploadRow(teacher.id, {
      lesson_id: null, filename: 'qoralama.mp4', original_name: 'qoralama.mp4',
      file_size: 6 * MB, mime_type: 'video/mp4', chunk_size: 5 * MB, total_chunks: 2, status: 'uploading',
    });
    const dInit = await fn('video-upload', teacher.token, { action: 'init', uploadId: draft.id });
    check('darsiz upload ham Oracle’ga init bo‘ladi', dInit.body?.backend === 'oracle' && (dInit.body?.parts ?? []).length === 2,
      JSON.stringify(dInit.body).slice(0, 140));
    const dParts = [Buffer.alloc(5 * MB, 'q'), Buffer.alloc(1 * MB, 'r')];
    let dPut = true;
    for (let i = 0; i < dInit.body.parts.length; i++) {
      const r = await fetch(dInit.body.parts[i].url, { method: 'PUT', body: dParts[i] });
      if (!r.ok) dPut = false;
    }
    check('qoralama bo‘laklari qabul bo‘ldi', dPut, String(s3.partsOf(dInit.body.objectKey)));
    const dDone = await fn('video-upload', teacher.token, { action: 'complete', uploadId: draft.id, duration: 45 });
    check('complete: needsLesson ha, videoFileId yo‘q',
      dDone.body?.success === true && dDone.body?.needsLesson === true && dDone.body?.videoFileId == null,
      JSON.stringify(dDone.body).slice(0, 180));
    const draftKey = String(dDone.body?.storagePath ?? '');
    check('kalit qaytarildi va fayl bucketda', draftKey === dInit.body.objectKey
      && s3.object(draftKey)?.length === 6 * MB, `${draftKey}/${s3.object(draftKey)?.length}`);
    check('video_files qatori yaratilmadi (dars yo‘q)',
      ((await sql('select count(*)::int as n from public.video_files where storage_path = $1', [draftKey]))[0]?.n) === 0,
      JSON.stringify(await sql('select lesson_id from public.video_files where storage_path = $1', [draftKey])));
    const dRows = (await service.from('video_files').select('id').in('storage_path', [draftKey])).data ?? [];
    check('fayl keyingi qadamda (dars yaratilganda) qo‘shiladi', dRows.length === 0);
    check('upload holati „completed“ qoladi',
      (await service.from('video_uploads').select('status').eq('id', draft.id).single()).data.status === 'completed');
    const draftForeign = await fn('video-upload', other.token, { action: 'complete', uploadId: draft.id });
    check('begona foydalanuvchi qoralamaga kira olmaydi', draftForeign.status === 403, JSON.stringify(draftForeign.body).slice(0, 90));
  } else {
    /* ------------------------------------------ Supabase chunk yo‘li (regressiya) */
    sec('1. kalit sozlanmagan — eski yo‘l o‘zgarmaydi');
    const up = await uploadRow(teacher.id, {
      lesson_id: lessonId, filename: 'chunk-dars.mp4', original_name: 'chunk-dars.mp4',
      file_size: 2048, mime_type: 'video/mp4', chunk_size: 1024, total_chunks: 2, status: 'uploading',
    });
    const init = await fn('video-upload', teacher.token, { action: 'init', uploadId: up.id });
    check('init javobi „supabase“', init.body?.backend === 'supabase', JSON.stringify(init.body).slice(0, 120));
    check('Oracle ustunlari bo‘sh qoladi',
      (await service.from('video_uploads').select('object_key,object_upload_id,storage_backend').eq('id', up.id).single()).data
        .object_key === null);

    sec('2. chunklar yig‘iladi');
    const a = Buffer.alloc(1024, 'm');
    const b = Buffer.concat([Buffer.alloc(1000, 'n'), Buffer.from('TAIL')]);
    const TOTAL = a.length + b.length;
    const sendChunk = async (index, buf, total = 2) => {
      const form = new FormData();
      form.set('uploadId', up.id);
      form.set('chunkIndex', String(index));
      form.set('totalChunks', String(total));
      form.set('fileName', 'chunk-dars.mp4');
      form.set('chunk', new File([buf], 'chunk', { type: 'video/mp4' }));
      return fn('video-upload', teacher.token, null, form);
    };
    const c0 = await sendChunk(0, a);
    check('1-chunk qabul bo‘ldi', c0.status === 200 && c0.body?.uploadedChunks === 1, JSON.stringify(c0.body).slice(0, 140));
    check('chunk bazada hisobga o‘tadi',
      Number((await service.from('video_uploads').select('upload_progress').eq('id', up.id).single()).data.upload_progress) === 50);
    const bad = await sendChunk(5, a, 2);
    check('chunkIndex total_chunks’dan katta bo‘lsa 400', bad.status === 400, JSON.stringify(bad.body).slice(0, 120));
    const c1 = await sendChunk(1, b);
    check('oxirgi chunk video yaratadi', c1.status === 200 && !!c1.body?.videoFileId, JSON.stringify(c1.body).slice(0, 160));
    const vf = (await service.from('video_files').select('*').eq('id', c1.body.videoFileId).single()).data;
    check('video_files.storage_backend = supabase', vf?.storage_backend === 'supabase', String(vf?.storage_backend));
    const dl = await service.storage.from('videos').download(vf.storage_path);
    const bytes = Buffer.from(await dl.data.arrayBuffer());
    check('birlashtirilgan fayl bucketda to‘liq', bytes.length === TOTAL &&
      createHash('sha256').update(Buffer.concat([a, b])).digest('hex') === createHash('sha256').update(bytes).digest('hex'),
      `${bytes.length}`);
    const tmp = (await service.storage.from('videos').list('chunks')).data ?? [];
    check('chunk fayllari tozalandi', tmp.length === 0, JSON.stringify(tmp).slice(0, 120));

    sec('3. playback Supabase signed URL beradi');
    const play = await fn('video-playback', teacher.token, { action: 'init_session', lessonId });
    const su = String(play.body?.signedUrl ?? '');
    check('havola shu stack’ning storage’iga ishora qiladi',
      play.status === 200 && su.startsWith(BASE) && su.includes('videos/'), su.slice(0, 120));
    const got = await fetch(su);
    check('fayl havoladan o‘qiladi', got.status === 200 && (await got.arrayBuffer()).byteLength === TOTAL, String(got.status));

    sec('4. qator Oracle’ni ko‘rsatsa — jimjit Supabase’ga tushmaydi');
    const oracleRow = (await service.from('video_files').insert({
      lesson_id: lessonId, original_filename: 'yoq-video.mp4', storage_path: 'videos/2026/oracle-only.mp4',
      storage_backend: 'oracle', processing_status: 'completed', qualities: [],
    }).select('id').single()).data;
    const broken = await fn('video-playback', teacher.token, { action: 'init_session', lessonId, videoId: oracleRow.id });
    check('500 va sababi aytiladi (soxta 404 emas)',
      broken.status === 500 && /OBJECT_\*/.test(String(broken.body?.error)), JSON.stringify(broken.body).slice(0, 160));
    await service.from('video_files').delete().eq('id', oracleRow.id);

    sec('5. ruxsat eshiklari');
    const foreign = await uploadRow(teacher.id, {
      lesson_id: lessonId, filename: 'begona.mp4', file_size: 1024, mime_type: 'video/mp4',
      chunk_size: 1024, total_chunks: 1, status: 'uploading',
    });
    const f = new FormData();
    f.set('uploadId', foreign.id);
    f.set('chunkIndex', '0');
    f.set('chunk', new File([Buffer.alloc(1024)], 'x', { type: 'video/mp4' }));
    check('begona upload’ga chunk yozib bo‘lmaydi', (await fn('video-upload', other.token, null, f)).status === 403);
    check('token siz chunk 401', (await fn('video-upload', null, null, f)).status === 401);

    sec('6. qoralama kurs — dars bo‘lmasa video_files yaratilmaydi');
    const draft = await uploadRow(teacher.id, {
      lesson_id: null, filename: 'qoralama.mp4', original_name: 'qoralama.mp4',
      file_size: 1024, mime_type: 'video/mp4', chunk_size: 1024, total_chunks: 1, status: 'uploading',
    });
    const dForm = new FormData();
    dForm.set('uploadId', draft.id);
    dForm.set('chunkIndex', '0');
    dForm.set('totalChunks', '1');
    dForm.set('fileName', 'qoralama.mp4');
    dForm.set('duration', '45');
    dForm.set('chunk', new File([Buffer.alloc(1024, 'q')], 'qoralama.mp4', { type: 'video/mp4' }));
    const dRes = await fn('video-upload', teacher.token, null, dForm);
    check('chunk qabul bo‘ldi, needsLesson ha', dRes.status === 200 && dRes.body?.needsLesson === true
      && dRes.body?.videoFileId == null, JSON.stringify(dRes.body).slice(0, 180));
    const dPath = String(dRes.body?.storagePath ?? '');
    check('yig‘ilgan fayl storage’da bor', !!dPath && (await service.storage.from('videos').download(dPath)).error === null, dPath);
    check('video_files qatori yo‘q',
      ((await sql('select count(*)::int as n from public.video_files where storage_path = $1', [dPath]))[0]?.n) === 0);
    check('upload „completed“',
      (await service.from('video_uploads').select('status').eq('id', draft.id).single()).data.status === 'completed');
    await service.storage.from('videos').remove([dPath]).catch(() => null);
  }
} catch (error) {
  check('FAZA jaryoni uzilishi', false, String(error?.message ?? error));
} finally {
  /* --------------------------------------------------- vakitncha yozuvlar o‘chadi */
  for (const cid of madeCourses) {
    const lessons = (await sql('select id from public.lessons where module_id in (select id from public.course_modules where course_id = $1)', [cid])).map(r => r.id);
    const files = (await sql('select id from public.video_files where lesson_id = any($1)', [lessons])).map(r => r.id);
    if (files.length) {
      for (const t of ['video_playback_sessions', 'video_signed_urls', 'video_analytics', 'video_watch_history']) {
        await sql(`delete from public.${t} where video_file_id = any($1)`, [files]).catch(() => {});
      }
    }
    await sql('delete from public.video_files where lesson_id = any($1)', [lessons]).catch(() => {});
    await sql('delete from public.video_uploads where lesson_id = any($1)', [lessons]).catch(() => {});
    if (lessons.length) await sql('delete from public.lessons where id = any($1)', [lessons]).catch(() => {});
    await sql('delete from public.course_modules where course_id = $1', [cid]).catch(() => {});
    await sql('delete from public.enrollments where course_id = $1', [cid]).catch(() => {});
    await sql('delete from public.courses where id = $1', [cid]).catch(() => {});
  }
  for (const id of madeUsers) {
    await sql('delete from public.video_uploads where user_id = $1', [id]).catch(() => {});
    await sql('delete from public.user_roles where user_id = $1', [id]).catch(() => {});
    await sql('delete from public.profiles where id = $1', [id]).catch(() => {});
    await sql('delete from auth.users where id = $1', [id]).catch(() => {});
  }
  const left = (await sql("select count(*)::int as n from public.video_uploads where filename like '%dars%' or filename in ('bekor.mp4','chunk-dars.mp4','qoralama.mp4')"))[0]?.n ?? -1;
  check('tozalashdan keyin test upload qatorlari qolmadi', left === 0, String(left));
  await running.close();
  await s3?.close();
  const passed = results.filter(r => r[0] === 'ok').length;
  for (const [state, name, detail] of results) {
    console.log(`${state === 'ok' ? '✓' : '✗'} ${name}${state === 'ok' || !detail ? '' : ` → ${detail}`}`);
  }
  const failed = results.length - passed;
  console.log(`\n[${PHASE}] ${passed}/${results.length} oʻtdi${failed ? ` — ${failed} TA XATO` : ''}`);
  process.exit(failed ? 1 : 0);
}
