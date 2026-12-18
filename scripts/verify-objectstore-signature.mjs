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
  canonicalQuery,
  encodeRfc3986,
  objectStoreConfig,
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
}

console.log(`\n${pass}/${pass + fail} o‘tdi (etalon: ${interpreter} + botocore)`);
process.exitCode = fail ? 1 : 0;
