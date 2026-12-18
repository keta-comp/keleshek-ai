/**
 * Oracle Cloud (Always Free) Object Storage — kurs videolarini yuklash arakchisi.
 *
 *   node scripts/oracle-video.mjs check
 *   node scripts/oracle-video.mjs probe
 *   node scripts/oracle-video.mjs upload videos\dars-01.mp4 --lesson <uuid> --duration 842 --register
 *   node scripts/oracle-video.mjs list --prefix videos/
 *   node scripts/oracle-video.mjs delete videos/<uuid>/dars-01.mp4
 *
 * Kalitlar `local-stack/oracle-secret.json`dan (yoki OBJECT_* muhit
 * oʻzgaruvchilaridan) oʻqiladi — qiymatlar HECH QACHON chop etilmaydi. Katta
 * fayllar multipart bilan boʻlak-boʻlak yuboriladi: edge/brauzer oʻlcham
 * chekloviga tushmaymiz va uzilgan yuklashni qayta boshlash arzon.
 *
 * `--register` — `video_files` qatori PROD bazaga Management API orqali
 * yoziladi (service rol). Lokal stackda sinash uchun chiqarilgan SQLni
 * `node local-stack/cli.mjs sql` ga bering.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { open, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  completeMultipartUpload,
  createMultipartUpload,
  deleteObject,
  headObject,
  objectStoreConfig,
  presignUrl,
  putObject,
  signRequest,
} from '../supabase/functions/_shared/objectStore.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SECRET_FILE = path.join(ROOT, 'local-stack', 'oracle-secret.json');
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEFAULT_PART_MB = 16;

/* --------------------------------------------------------------------- kirish */

const argv = process.argv.slice(2);
const command = argv[0];
const flag = name => {
  const i = argv.findIndex(a => a === `--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
};
const has = name => argv.includes(`--${name}`);
const arg = (name, fallback) => flag(name) ?? fallback;

function die(msg) {
  console.error(`XATO: ${msg}`);
  process.exit(1);
}

/* --------------------------------------------------------------------- sozlama */

function loadConfig() {
  const env = { ...process.env };
  if (existsSync(SECRET_FILE)) {
    let raw;
    try {
      raw = JSON.parse(readFileSync(SECRET_FILE, 'utf8'));
    } catch (err) {
      die(`${rel(SECRET_FILE)} oʻqilmadi: ${err.message}`);
    }
    env.VIDEO_PROVIDER ??= raw.provider ?? 'oracle';
    env.OBJECT_ENDPOINT ??= raw.endpoint;
    env.OBJECT_REGION ??= raw.region;
    env.OBJECT_BUCKET ??= raw.bucket;
    env.OBJECT_ACCESS_KEY_ID ??= raw.accessKeyId;
    env.OBJECT_SECRET_ACCESS_KEY ??= raw.secretAccessKey;
    env.OBJECT_FORCE_PATH ??= String(raw.forcePathStyle ?? true);
  }
  env.VIDEO_PROVIDER ??= 'oracle'; // bu arakchi faqat oracle/s3 uchun yozilgan
  const config = objectStoreConfig(env);
  if (!config) {
    die(
      `sozlama toʻliq emas. ${rel(SECRET_FILE)} yarating (namuna: ` +
        `local-stack/oracle-secret.example.json) yoki OBJECT_* muhit oʻzgaruvchilarini bering.`
    );
  }
  if (/(example|your|change)/i.test(config.accessKeyId) || /<[A-Z_]+>/.test(`${config.endpoint}${config.accessKeyId}${config.region}${config.bucket}`)) {
    die('kalitlar namunadagi soxta qiymatlar — OCI konsolidagi Customer Secret Key ni yozing.');
  }
  return config;
}

const rel = p => path.relative(ROOT, p);
const describe = config =>
  `bucket=${config.bucket}  region=${config.region}  host=${new URL(config.endpoint).host}  pathStyle=${config.forcePathStyle}`;

/** SQL/URL ga faqat belgilangan belgilar kiradi — kalit bizning qoʻlimizda. */
function safeKey(value) {
  const key = String(value).replace(/^\/+/, '');
  if (!/^[A-Za-z0-9._\-/ ]{1,512}$/.test(key) || key.includes('..')) {
    die(`obyekt kaliti yaroqsiz: ${key.slice(0, 60)}`);
  }
  return key;
}

const videoKey = (lessonId, filename) =>
  `videos/${lessonId}/${path.basename(String(filename)).replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 120)}`;

/* ------------------------------------------------------------------ obyekt roʻyxati */

async function listObjects(config, prefix, maxItems) {
  const signed = await signRequest({
    config,
    method: 'GET',
    key: '',
    query: { 'list-type': '2', prefix, 'max-keys': String(maxItems) },
    payload: '',
  });
  const res = await fetch(signed.url, { headers: signed.headers });
  const text = await res.text();
  if (!res.ok) {
    const msg = (text.match(/<Message>([^<]+)/)?.[1] ?? text).slice(0, 240);
    throw new Error(`ListObjectsV2 ${res.status}: ${msg}`);
  }
  return [...text.matchAll(/<Contents>[\s\S]*?<Key>([^<]+)<\/Key>[\s\S]*?<Size>(\d+)<\/Size>[\s\S]*?<LastModified>([^<]+)<\/LastModified>[\s\S]*?<\/Contents>/g)].map(
    ([, key, size, modified]) => ({ key, size: Number(size), modified })
  );
}

/* -------------------------------------------------------------------- buyruqlar */

async function cmdCheck() {
  const config = loadConfig();
  console.log(`sozlama: ${describe(config)}`);
  console.log(`access key: ${config.accessKeyId.slice(0, 4)}… (${config.accessKeyId.length} belgi)`);
  console.log(`secret key: chop etilmaydi (${config.secretAccessKey.length} belgi)`);
  let items;
  try {
    items = await listObjects(config, '', 5);
  } catch (err) {
    die(err.message);
  }
  console.log(`bogʻlandi, namunalar: ${items.length}`);
  for (const o of items) console.log(`  ${o.key}  ${(o.size / 1024 / 1024).toFixed(1)} MB`);
}

async function cmdProbe() {
  const config = loadConfig();
  const key = `probe/${new Date().toISOString().slice(0, 10)}-${Math.random().toString(36).slice(2, 8)}.txt`;
  const text = `keleshek sigv4 probe ${new Date().toISOString()}`;
  console.log(`probe (${describe(config)})`);
  const put = await putObject(config, key, text, 'text/plain');
  if (put.status !== 200) die(`PUT ${put.status}: ${(await put.text()).slice(0, 300)}`);
  console.log('  PUT    200');
  const head = await headObject(config, key);
  console.log(`  HEAD   ${head.status} length=${head.headers.get('content-length')}`);
  const got = await (await fetch(await presignUrl({ config, method: 'GET', key, expires: 120 }))).text();
  if (got !== text) die(`GET mazmuni farq qildi: ${got.slice(0, 60)}`);
  console.log('  GET    presigned, mazmun mos');
  console.log(`  DELETE ${(await deleteObject(config, key)).status}`);
  console.log('yaxshi: imzo, yuklash, oʻqish va oʻchirish ishlaydi.');
}

async function cmdUpload() {
  const file = argv[1];
  if (!file || !existsSync(path.resolve(ROOT, file))) die(`fayl topilmadi: ${file}`);
  const filePath = path.resolve(ROOT, file);
  const lessonId = arg('lesson');
  if (!UUID_RE.test(String(lessonId))) die('--lesson <uuid> talab qilinadi (darsning haqiqiy ID si).');
  const stat = statSync(filePath);
  const sizeMb = stat.size / 1024 / 1024;
  const partBytes = Math.max(DEFAULT_PART_MB, Number(arg('part-mb')) || DEFAULT_PART_MB) * 1024 * 1024;
  const config = loadConfig();
  const key = safeKey(arg('key') || videoKey(lessonId, file));
  const contentType = arg('content-type', file.endsWith('.webm') ? 'video/webm' : 'video/mp4');
  const started = Date.now();

  console.log(`${path.basename(file)}  ${sizeMb.toFixed(1)} MB  →  ${key}`);
  console.log(`  ${describe(config)}`);

  const { status, uploadId, text } = await createMultipartUpload(config, key, contentType);
  if (!uploadId) die(`multipart boshlanmadi (${status}): ${text.slice(0, 300)}`);

  const parts = [];
  try {
    const fh = await open(filePath, 'r');
    try {
      let index = 0;
      for (let offset = 0; offset < stat.size; offset += partBytes) {
        index++;
        const length = Math.min(partBytes, stat.size - offset);
        const buf = Buffer.alloc(length);
        await fh.read(buf, 0, length, offset);
        const url = await presignUrl({
          config, method: 'PUT', key, expires: 3600,
          query: { uploadId, partNumber: String(index) },
        });
        const res = await fetch(url, { method: 'PUT', body: buf, headers: { 'content-type': contentType } });
        const etag = res.headers.get('etag');
        if (!res.ok || !etag) {
          throw new Error(`${index}-boʻlak yuborilmadi (${res.status}): ${(await res.text()).slice(0, 240)}`);
        }
        parts.push({ partNumber: index, etag });
        const done = offset + length;
        const rate = done / 1024 / 1024 / Math.max(0.4, (Date.now() - started) / 1000);
        process.stdout.write(`  ${((done / stat.size) * 100).toFixed(0)}%  ${(done / 1024 / 1024).toFixed(0)}/${sizeMb.toFixed(0)} MB  ${rate.toFixed(1)} MB/s   \r`);
      }
    } finally {
      await fh.close();
    }
    process.stdout.write('\n');
  } catch (err) {
    console.error(`  ${err.message}`);
    const abort = await signRequest({ config, method: 'DELETE', key, query: { uploadId }, payload: '' });
    await fetch(abort.url, { method: 'DELETE', headers: abort.headers });
    die('yuklash toʻxtadi, boʻlaklar tozalandi — qayta urinib koʻring.');
  }

  const fin = await completeMultipartUpload(config, key, uploadId, parts);
  if (!fin.ok) die(`yakunlanmadi (${fin.status}): ${(fin.text || '').slice(0, 400)}`);
  console.log(`  tayyor: ${parts.length} boʻlak, ${((Date.now() - started) / 1000).toFixed(0)}s`);

  const sql = registerSql({
    lessonId,
    key,
    size: stat.size,
    duration: Number(arg('duration')) || null,
    title: arg('title', ''),
  });
  if (has('register')) {
    await applyProdSql(sql);
    console.log('  video_files qatori PROD ga yozildi.');
  } else {
    console.log('\nbazaga yozish uchun --register qoʻshing; SQL tayyor:');
    console.log(sql.split('\n').map(l => `  ${l}`).join('\n'));
  }
}

/**
 * `storage_backend='oracle'` — fayl qayerda yotgani qatorda yoziladi:
 * `video-playback` bitta ustundan ikkala manbaga ham havola beradi, shuning
 * uchun manba tanlash taxmin qilinmaydi (20261219120000 migratsiyasi).
 */
function registerSql({ lessonId, key, size, duration, title }) {
  const clean = title.replace(/[^\p{L}\p{N} .,_()-]/gu, '').slice(0, 120);
  const filename = path.basename(key).replace(/\.[^.]+$/, '');
  return [
    'BEGIN;',
    'insert into public.video_files',
    '  (lesson_id, original_filename, original_size, storage_path, storage_backend, duration, qualities, hls_playlist_path, processing_status)',
    'values',
    `  ('${lessonId}', '${clean || filename}', ${size}, '${key}', 'oracle', ${duration ?? 'null'}, '[]'::jsonb, null, 'completed')`,
    'on conflict do nothing;',
    'COMMIT;',
  ].join('\n');
}

async function applyProdSql(sql) {
  const tmp = path.join(ROOT, '.cache', `oracle-register-${Date.now()}.sql`);
  mkdirSync(path.dirname(tmp), { recursive: true });
  writeFileSync(tmp, sql, 'utf8');
  try {
    execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'apply-prod-sql.mjs'), rel(tmp)], { stdio: 'inherit', cwd: ROOT });
  } catch {
    die('video_files qatori yozilmadi (yuqoridagi xabarga qarang); fayl OCI da qoldi — qayta urinin.');
  } finally {
    await rm(tmp, { force: true });
  }
}

async function cmdList() {
  const config = loadConfig();
  const prefix = arg('prefix', 'videos/');
  const items = await listObjects(config, prefix, Number(arg('limit')) || 100);
  if (!items.length) {
    console.log(`boʻsh (prefiks: ${prefix})`);
    return;
  }
  let total = 0;
  for (const o of items) {
    total += o.size;
    console.log(`${(o.size / 1024 / 1024).toFixed(1).padStart(8)} MB  ${o.modified.slice(0, 16)}  ${o.key}`);
  }
  console.log(`${items.length} obyekt, ${(total / 1024 / 1024 / 1024).toFixed(2)} GB`);
}

async function cmdDelete() {
  const key = safeKey(argv[1] ?? '');
  const res = await deleteObject(loadConfig(), key);
  console.log(`${key}: ${res.status}`);
  if (res.status !== 204 && res.status !== 200) die(`oʻchirilmadi: ${(await res.text()).slice(0, 200)}`);
}

/* ----------------------------------------------------------------------- jadval */

const commands = { check: cmdCheck, probe: cmdProbe, upload: cmdUpload, list: cmdList, delete: cmdDelete };
if (!commands[command]) {
  console.log(
    [
      'ishlatish: node scripts/oracle-video.mjs <buyruq>',
      '  check                              sozlama va bogʻlanishni tekshiradi',
      '  probe                              yozib/oʻqib/oʻchirib imzoni sinaydi',
      '  upload <fayl> --lesson <uuid> [--duration sekund] [--title nom] [--register]',
      '  list [--prefix videos/] [--limit 100]',
      '  delete <kalit>',
    ].join('\n')
  );
  process.exit(command ? 1 : 0);
}
await commands[command]();
