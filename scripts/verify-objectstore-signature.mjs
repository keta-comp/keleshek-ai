/**
 * `objectStore.mjs` imzosi botocore (AWS rasmiy kutubxonasi) bilan bir xil
 * natija berishini tekshiradi — Oracle S3-uyg‘un API SigV4 kutgani uchun
 * imzo mantig‘idagi har qanday xato yuklash yoki plerni sindiradi.
 *
 *   npm run verify:oracle
 *
 * Python + botocore bo‘lmasa darvoza “skip” bilan chiqadi (CI’da majburiy
 * emas), lekin Oracle yo‘li yoqilganda mashinada bir marta yugurtirilishi
 * shart: imzo testi faqat tashqi etalon bilan ma’noga ega.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  abortMultipartUpload,
  completeMultipartUpload,
  createMultipartUpload,
  canonicalQuery,
  encodeRfc3986,
  headObject,
  listParts,
  objectStoreConfig,
  partUploadUrl,
  presignUrl,
  signRequest,
} from '../supabase/functions/_shared/objectStore.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
let pass = 0;
let fail = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '  → ' + detail : ''}`);
  ok ? pass++ : fail++;
};

/* -------------------------------------------------- etalonsiz (mustaqil) tekshiruv */
check('bo‘shliq %20 bo‘ladi, + emas', encodeRfc3986('a b') === 'a%20b', encodeRfc3986('a b'));
check('qavs SigV4 bo‘yicha kodlanadi', encodeRfc3986('f(1).mp4') === 'f%281%29.mp4', encodeRfc3986('f(1).mp4'));
check('kanonik so‘rov kalit bo‘yicha saralanadi',
  canonicalQuery({ b: '2', a: '1' }) === 'a=1&b=2', canonicalQuery({ b: '2', a: '1' }));
check('bo‘sh qiymat saqlanadi (uploads=)', canonicalQuery({ uploads: '' }) === 'uploads=');
// Bayt tartibi: `localeCompare` 'uploadId'ni 'X-Amz-...'dan oldinga qo‘yardi.
check('katta harot oldin keladi (bayt tartibi)',
  canonicalQuery({ uploadId: '1', 'X-Amz-Date': '2' }) === 'X-Amz-Date=2&uploadId=1',
  canonicalQuery({ uploadId: '1', 'X-Amz-Date': '2' }));
check('VIDEO_PROVIDER=supabase → oracle yo‘li o‘chiq',
  objectStoreConfig({ VIDEO_PROVIDER: 'supabase' }) === null);
check('to‘liq bo‘lmagan config → null',
  objectStoreConfig({ VIDEO_PROVIDER: 'oracle', OBJECT_BUCKET: 'b' }) === null);
check('to‘liq config o‘qiladi',
  objectStoreConfig({
    VIDEO_PROVIDER: 'oracle', OBJECT_ENDPOINT: 'https://x.compat.objectstorage.eu-frankfurt-1.oraclecloud.com/',
    OBJECT_REGION: 'eu-frankfurt-1', OBJECT_BUCKET: 'b', OBJECT_ACCESS_KEY_ID: 'a', OBJECT_SECRET_ACCESS_KEY: 's',
  })?.region === 'eu-frankfurt-1');

/* ------------------------------------------------- multipart oqimi (soxta S3) */
/**
 * Brauzer→Oracle yuklash oqimi (`video-upload` edge funksiyasi shu
 * funksiyalarni chaqiradi). Soxta server S3 javoblarini taqlid qiladi:
 * imzoni QAYTA hisoblamaydi (uning to‘g‘riligini yuqoridagi botocore
 * qismi tekshiradi), lekin so‘rov tuzilishi, XML parse va xato
 * xabarlarini haqiqiy holatda sinaydi.
 */
{
  const { createServer } = await import('node:http');
  const uploads = new Map();
  const seen = [];
  let completeBody = '';
  let failNextCreate = false;
  const xml = (res, status, body) => {
    res.writeHead(status, { 'content-type': 'application/xml' });
    res.end(body);
  };
  const err = (res, code, message) =>
    xml(res, 403, `<Error><Code>${code}</Code><Message>${message}</Message><RequestId>r1</RequestId></Error>`);

  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const key = decodeURIComponent(url.pathname.replace(/^\/bucket\//, ''));
    const signed = !!req.headers.authorization || !!url.searchParams.get('X-Amz-Signature');
    seen.push({ method: req.method, path: url.pathname, search: url.search, authorization: req.headers.authorization ?? '' });
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      const body = Buffer.concat(chunks).toString('utf8');
      if (!signed) return err(res, 'AccessDenied', 'imzo topilmadi');
      const up = req.method === 'POST' && url.searchParams.has('uploads');
      if (up) {
        if (failNextCreate) return err(res, 'InvalidBucketName', 'buket nomini yoqtirmadim');
        const id = `UP-${uploads.size + 1}`;
        uploads.set(id, { key, parts: new Map(), completed: false });
        return xml(res, 200, `<InitiateMultipartUploadResult><Bucket>bucket</Bucket><Key>${key}</Key><UploadId>${id}</UploadId></InitiateMultipartUploadResult>`);
      }
      const id = url.searchParams.get('uploadId');
      const store = uploads.get(id);
      if (req.method === 'PUT' && url.searchParams.has('partNumber')) {
        if (!store) return err(res, 'NoSuchUpload', 'multipart yo‘q');
        const n = Number(url.searchParams.get('partNumber'));
        store.parts.set(n, { etag: `"etag-${n}"`, size: Buffer.byteLength(body) });
        res.writeHead(200, { etag: `"etag-${n}"` });
        return res.end();
      }
      if (req.method === 'GET' && store) {
        const max = Number(url.searchParams.get('max-parts') || '1000');
        const marker = Number(url.searchParams.get('part-number-marker') || '0');
        const all = [...store.parts.entries()].filter(([n]) => n > marker).sort((a, b) => a[0] - b[0]);
        const page = all.slice(0, max);
        const more = all.length > page.length;
        const blocks = page
          .map(([n, p]) => `<Part><PartNumber>${n}</PartNumber><ETag>${p.etag}</ETag><Size>${p.size}</Size></Part>`)
          .join('');
        return xml(
          res,
          200,
          `<ListPartsResult><Bucket>bucket</Bucket><Key>${store.key}</Key><UploadId>${id}</UploadId>` +
            `<MaxParts>${max}</MaxParts><IsTruncated>${more}</IsTruncated>` +
            (more ? `<NextPartNumberMarker>${page[page.length - 1][0]}</NextPartNumberMarker>` : '') +
            blocks +
            `</ListPartsResult>`
        );
      }
      if (req.method === 'POST' && store) {
        completeBody = body;
        const wanted = [...body.matchAll(/<PartNumber>(\d+)<\/PartNumber>\s*<ETag>([^<]*)<\/ETag>/g)]
          .map(m => [Number(m[1]), m[2].replace(/&amp;/g, '&').replace(/&quot;/g, '"')]);
        const order = wanted.map(([n]) => n);
        if (String(order) !== String([...order].sort((a, b) => a - b))) {
          return err(res, 'InvalidPartOrder', 'PartNumber tartibsiz');
        }
        for (const [n, etag] of wanted) {
          if (store.parts.get(n)?.etag !== etag) return err(res, 'InvalidPart', `${n}-bo‘lak ETag’i mos emas`);
        }
        store.completed = true;
        return xml(res, 200, `<CompleteMultipartUploadResult><Location>http://127.0.0.1/bucket/${store.key}</Location><Key>${store.key}</Key></CompleteMultipartUploadResult>`);
      }
      if (req.method === 'DELETE' && store) {
        uploads.delete(id);
        res.writeHead(204);
        return res.end();
      }
      if (req.method === 'HEAD') {
        const obj = [...uploads.values()].find(u => u.key === key && u.completed);
        const size = obj ? [...obj.parts.values()].reduce((s, p) => s + p.size, 0) : 1234;
        res.writeHead(200, { 'content-length': String(size), 'content-type': 'video/mp4' });
        return res.end();
      }
      return err(res, 'MethodNotAllowed', `${req.method} ${url.search}`);
    });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const cfg = objectStoreConfig({
    VIDEO_PROVIDER: 'oracle',
    OBJECT_ENDPOINT: `http://127.0.0.1:${server.address().port}`,
    OBJECT_REGION: 'eu-frankfurt-1',
    OBJECT_BUCKET: 'bucket',
    OBJECT_ACCESS_KEY_ID: 'AKIAEXAMPLE',
    OBJECT_SECRET_ACCESS_KEY: 'secret-example',
  });

  const started = await createMultipartUpload(cfg, 'videos/u1/dars 01 (birinchi).mp4', 'video/mp4');
  check('multipart boshlandi — UploadId o‘qildi', started.ok && started.uploadId === 'UP-1', started.error || started.text);
  check('CreateMultipartUpload `?uploads=` bilan ketdi', seen.at(-1).search.startsWith('?uploads='), seen.at(-1).search);
  check('kalit yo‘lda RFC 3986 bo‘yicha kodlanadi (bo‘shliq/qavs)',
    seen.at(-1).path === '/bucket/videos/u1/dars%2001%20%28birinchi%29.mp4', seen.at(-1).path);
  failNextCreate = true;
  const broken = await createMultipartUpload(cfg, 'videos/u1/x.mp4');
  check('S3 xatosi `<Code>` dan o‘qiladi', !broken.ok && broken.error === 'InvalidBucketName: buket nomini yoqtirmadim', broken.error);
  failNextCreate = false;

  const key = 'videos/u1/dars 01 (birinchi).mp4';
  const partUrl = await partUploadUrl(cfg, key, 'UP-1', 1, 900);
  const q = new URL(partUrl).search;
  check('presigned bo‘lak havolasi imzo bilan', q.includes('X-Amz-Signature='), q.slice(0, 80));
  // Bayt tartibi buzilsa Oracle `SignatureDoesNotMatch` beradi (SigV4 kanonik
  // so‘rovni shu tartibda hisoblaydi) — eski xato aynan shu yerda edi.
  check('so‘rov parametrlari bayt tartibida',
    q.indexOf('X-Amz-Signature') < q.indexOf('partNumber') && q.indexOf('partNumber') < q.indexOf('uploadId'),
    q.replace(/[A-Za-z0-9+/=]{40,}/, '…'));

  const sizes = [5 * 1024 * 1024, 5 * 1024 * 1024, 1024];
  for (let i = 0; i < sizes.length; i++) {
    const u = await partUploadUrl(cfg, key, 'UP-1', i + 1, 900);
    const res = await fetch(u, { method: 'PUT', body: 'x'.repeat(sizes[i]) });
    if (!res.ok) check(`${i + 1}-bo‘lak PUT`, false, String(res.status));
  }
  check('uch bo‘lak ham bucketga yetdi', uploads.get('UP-1').parts.size === 3, String(uploads.get('UP-1').parts.size));

  const listed = await listParts(cfg, key, 'UP-1');
  check('ListParts qatorlari ajratib olindi',
    listed.ok && listed.parts.length === 3 && listed.parts[0].partNumber === 1, JSON.stringify(listed.parts));
  check('ETag kvoytki bilan saqlanadi (S3 shuni kutadi)', listed.parts[0].etag === '"etag-1"', listed.parts[0].etag);

  const paged = await listParts(cfg, key, 'UP-1', { maxParts: 2 });
  check('ListParts sahifalash yig‘adi (max-parts=2)', paged.ok && paged.parts.length === 3, String(paged.parts.length));

  const noUpload = await listParts(cfg, key, 'YO‘Q');
  check('ListParts noto‘g‘ri uploadId’da xato qaytaradi', !noUpload.ok && noUpload.status === 403, noUpload.error);

  const shuffled = [listed.parts[2], listed.parts[0], listed.parts[1]];
  const complete = await completeMultipartUpload(cfg, key, 'UP-1', shuffled);
  // Tartibni mijoz emas, biz belgilaymiz: S3 `PartNumber` o‘suvchi tartibini
  // kutadi, aks holda `InvalidPartOrder` qaytadi (soxta server shuni tekshiradi).
  check('bo‘laklar ichkarida saralanadi (tartibsiz ro‘yxat qabul bo‘ldi)',
    complete.ok && !!complete.location, complete.error);
  check('yakunlash XML’ida tartib 1,2,3',
    [...completeBody.matchAll(/<PartNumber>(\d+)/g)].map(m => m[1]).join(',') === '1,2,3',
    [...completeBody.matchAll(/<PartNumber>(\d+)/g)].map(m => m[1]).join(','));
  check('ETag XML’ga kvoytki bilan kiradi', completeBody.includes('&quot;etag-1&quot;'), completeBody.slice(0, 120));

  const head = await headObject(cfg, key);
  const headSize = Number(head.headers.get('content-length'));
  check('HEAD bucketdagi haqiqiy hajmni qaytaradi', head.ok && headSize === sizes.reduce((a, b) => a + b, 0), String(headSize));

  const started2 = await createMultipartUpload(cfg, 'videos/u2/abort.mp4');
  const aborted = await abortMultipartUpload(cfg, 'videos/u2/abort.mp4', started2.uploadId);
  check('Abort bo‘laklarni bucketdan olib tashlaydi', aborted.status === 204 && !uploads.has(started2.uploadId), String(aborted.status));

  server.close();
}

/* ------------------------------------------------------------------ botocore */
let ref;
let interpreter = null;
const candidates = ['python', 'python3'];
for (const py of candidates) {
  try {
    const out = execFileSync(py, [path.join(ROOT, 'scripts', 'oracle_sig_ref.py')], {
      encoding: 'utf8',
      cwd: mkdtempSync(path.join(os.tmpdir(), 'sigref-')),
      timeout: 120000,
    });
    ref = JSON.parse(out);
    interpreter = py;
    break;
  } catch (err) {
    // Windows'da `python3` Store stubi (boʻsh chiqish), CI'da `python` boʻlmasligi
    // mumkin — ikkinchi nomga oʻtamiz; botocore oʻzi boʻlmasa quyida skip qilinadi.
    if (String(err?.message || '').includes('JSON')) {
      console.log(`skip  etalon JSON qaytmadi (${py})`);
      break;
    }
  }
}
if (!ref) {
  console.log(
    `\nskip  botocore etaloni ishlatilmadi (${candidates.join('/')} yoʻq yoki botocore oʻrnatilmagan)`
  );
  console.log(`      lokal sinov: python -m pip install botocore && npm run verify:oracle`);
  console.log(`\n${pass}/${pass + fail} ichki tekshiruv o‘tdi`);
  process.exit(0);
}

const config = {
  endpoint: ref.endpoint,
  region: ref.region,
  bucket: ref.bucket,
  accessKeyId: ref.access_key,
  secretAccessKey: ref.secret_key,
  service: 's3',
  forcePathStyle: true,
};

/**
 * Etalonn imzolagan sanasi ishlatiladi — qiymatning o‘zi emas, ikkala tomonda
 * bir xil bo‘lishi muhim (`X-Amz-Date` scope'ga kiradi).
 */
function whenOf(caseName) {
  const stamp = ref.cases[caseName]?.amz_date;
  if (!/^\d{8}T\d{6}Z$/.test(String(stamp))) {
    throw new Error(`${caseName}: etalonda amz_date yo‘q (${stamp})`);
  }
  return new Date(
    `${stamp.slice(0, 4)}-${stamp.slice(4, 6)}-${stamp.slice(6, 8)}T${stamp.slice(9, 11)}:${stamp.slice(11, 13)}:${stamp.slice(13, 15)}Z`
  );
}

const sig = s => String(s).match(/Signature=([0-9a-f]+)/)?.[1] ?? null;
const signedHeaders = s => String(s).match(/SignedHeaders=([^,]+)/)?.[1] ?? null;
/** URL’ning faqat yo‘l qismi — so‘rov parametrlari tartibi ikkala tomonda
 *  turlicha bo‘lishi mumkin, kanonik yo‘l esa imzoning tarkibiga kiradi. */
const pathOf = u => {
  try {
    return new URL(u).pathname;
  } catch {
    return String(u ?? '');
  }
};

const KEY = 'videos/2026/dars-01.mp4';
const XML =
  '<?xml version="1.0" encoding="UTF-8"?>' +
  '<CompleteMultipartUpload><Part><PartNumber>1</PartNumber><ETag>&quot;aaa&quot;</ETag></Part></CompleteMultipartUpload>';

const headerCases = [
  ['get-obj', { method: 'GET', key: KEY, payload: '' }],
  ['put-obj', { method: 'PUT', key: KEY, payload: 'hello', headers: { 'content-type': 'video/mp4' } }],
  ['mp-create', {
    method: 'POST', key: KEY, query: { uploads: '' }, payload: '',
    headers: { 'content-type': 'video/mp4' },
  }],
  ['mp-complete', {
    method: 'POST', key: KEY, query: { uploadId: '7xQ~abc/123' }, payload: XML,
    headers: { 'content-type': 'application/xml' },
  }],
  ['delete-obj', { method: 'DELETE', key: KEY, payload: '' }],
  ['get-weird-key', { method: 'GET', key: 'videos/20 26/файл (1).mp4', payload: '' }],
];

for (const [name, opts] of headerCases) {
  const want = ref.cases[name];
  if (want?.error) {
    check(`${name}: etalon`, false, want.error.slice(0, 90));
    continue;
  }
  const mine = await signRequest({ config, when: whenOf(name), ...opts });
  check(`${name}: imzo botocore bilan bir xil`,
    sig(mine.headers.Authorization) === sig(want.authorization) &&
      signedHeaders(mine.headers.Authorization) === signedHeaders(want.authorization),
    sig(mine.headers.Authorization)?.slice(0, 12));
  check(`${name}: payload hash bir xil`,
    mine.headers['x-amz-content-sha256'] === want.payload_hash,
    `${mine.headers['x-amz-content-sha256']?.slice(0, 12)} vs ${want.payload_hash?.slice(0, 12)}`);
  check(`${name}: yo‘l kodlanishi botocore bilan bir xil`,
    pathOf(mine.url) === pathOf(want.url),
    `${pathOf(mine.url)} vs ${pathOf(want.url)}`);
}

const presignCases = [
  ['presign-get', {
    method: 'GET', key: KEY, expires: 3600,
    query: { 'response-content-disposition': 'attachment; filename="dars 01.mp4"' },
  }],
  ['presign-part', { method: 'PUT', key: KEY, expires: 900, query: { uploadId: '7xQ~abc/123', partNumber: '3' } }],
  ['presign-plain', { method: 'GET', key: KEY, expires: 600 }],
];

for (const [name, opts] of presignCases) {
  const want = ref.cases[name];
  if (want?.error) {
    check(`${name}: etalon`, false, want.error.slice(0, 90));
    continue;
  }
  const url = await presignUrl({ config, when: whenOf(name), ...opts });
  const got = url.match(/X-Amz-Signature=([0-9a-f]+)/)?.[1] ?? null;
  check(`${name}: presigned URL imzosi bir xil`, got === want.presign_signature,
    `${String(got).slice(0, 12)} vs ${String(want.presign_signature).slice(0, 12)}`);
  check(`${name}: SignedHeaders=${want.signed_headers}`,
    url.includes(`X-Amz-SignedHeaders=${encodeRfc3986(want.signed_headers ?? '')}`));
  check(`${name}: muddat mos`, url.includes(`X-Amz-Expires=${opts.expires}`));
  check(`${name}: yo‘l kodlanishi botocore bilan bir xil`,
    pathOf(url) === pathOf(want.url), `${pathOf(url)} vs ${pathOf(want.url)}`);
}

console.log(`\n${pass}/${pass + fail} o‘tdi (etalon: ${interpreter} + botocore)`);
process.exitCode = fail ? 1 : 0;
