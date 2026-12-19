/**
 * S3-uyg‘un obyektlar saqlagichi — AWS Signature Version 4.
 *
 * Nima uchun qo‘lda yozilgan: dars videolari Oracle Cloud (Always Free)
 * Object Storage’ga ko‘chirilmoqda, lekin edge funksiyalarga `@aws-sdk`
 * olib kirish hajm va sovuq start vaqtini oshiradi. Bu fayl Deno (edge) va
 * Node (CLI) da bir xil ishlaydi — Web Crypto va `fetch` bilan cheklangan.
 *
 * Sozlash (edge secret’lari yoki muhit o‘zgaruvchilari):
 *   VIDEO_PROVIDER          = supabase | oracle     (standart: supabase)
 *   OBJECT_ENDPOINT         = https://<namespace>.compat.objectstorage.<region>.oraclecloud.com
 *   OBJECT_REGION           = eu-frankfurt-1        (home region bo‘lsa us-east-1 ham yoritadi)
 *   OBJECT_BUCKET           = keleshek-videos
 *   OBJECT_ACCESS_KEY_ID    = OCI Customer Secret Key → Access Key
 *   OBJECT_SECRET_ACCESS_KEY= OCI Customer Secret Key → Secret Key
 *
 * Diqqat: Oracle S3-uyg‘un API SigV2’ni QABUL QILMAYDI (docs), shuning uchun
 * imzo Version 4 va `x-amz-content-sha256` majburiy.
 */

const encoder = new TextEncoder();

/** RFC 3986 bo‘yicha URI-kodlash: `encodeURIComponent` bo‘shliqni `%20` emas, `+` qilib beradi. */
export function encodeRfc3986(value) {
  return encodeURIComponent(String(value)).replace(
    /[!'()*]/g,
    c => `%${c.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

/** Foizli-escape buzan kalit (`100% ishladi.mp4`) — `decodeURIComponent`
 *  shunda URIError otadi, kanoniklashuv to‘xtamasligi uchun ushlab qolinadi. */
function safeDecodeSegment(segment) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/** Yo‘ldagi har bir segment alohida kodlanadi, `/` saqlanadi. */
export function canonicalUriPath(path) {
  return path
    .split('/')
    .map(seg => encodeRfc3986(safeDecodeSegment(seg)))
    .join('/');
}

async function sha256Hex(data) {
  const buf = typeof data === 'string' ? encoder.encode(data) : data;
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function hmacRaw(key, data) {
  const k = typeof key === 'string' ? encoder.encode(key) : key;
  const cryptoKey = await crypto.subtle.importKey('raw', k, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signed = await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(data));
  return new Uint8Array(signed);
}

const hmacHex = async (key, data) =>
  [...(await hmacRaw(key, data))].map(b => b.toString(16).padStart(2, '0')).join('');

export async function deriveSigningKey(secretAccessKey, dateStamp, region, service = 's3') {
  const kDate = await hmacRaw(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = await hmacRaw(kDate, region);
  const kService = await hmacRaw(kRegion, service);
  return hmacRaw(kService, 'aws4_request');
}

/** `Date` → `20261219T020304Z`. */
export function amzDate(when = new Date()) {
  return when.toISOString().replace(/[:-]|\.\d{3}/g, '');
}

function hostOf(endpoint) {
  return new URL(endpoint).host;
}

/**
 * So‘rovni sarlavha (Authorization) bilan imzolaydi — server tomonidagi
 * PUT/DELETE/List uchun.
 *
 * @returns {Promise<{url: string, headers: Record<string,string>}>}
 */
export async function signRequest(opts) {
  const {
    config,
    method = 'GET',
    key = '',
    query = {},
    headers = {},
    payload = '',
    when = new Date(),
  } = opts;
  const { region, service = 's3', accessKeyId, secretAccessKey } = config;
  const adate = amzDate(when);
  const dateStamp = adate.slice(0, 8);
  const path = objectPath(config, key);
  const payloadHash = opts.payloadHash ?? (await sha256Hex(payload));

  const allHeaders = {
    host: hostOf(config.endpoint),
    'x-amz-date': adate,
    'x-amz-content-sha256': payloadHash,
    ...lower(headers),
  };
  const signedHeaderNames = Object.keys(allHeaders).sort();
  const canonicalHeaders = signedHeaderNames.map(n => `${n}:${String(allHeaders[n]).trim()}\n`).join('');

  const canonicalRequest = [
    method.toUpperCase(),
    canonicalUriPath(path),
    canonicalQuery(query),
    canonicalHeaders,
    signedHeaderNames.join(';'),
    payloadHash,
  ].join('\n');

  const scope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = ['AWS4-HMAC-SHA256', adate, scope, await sha256Hex(canonicalRequest)].join('\n');
  const signingKey = await deriveSigningKey(secretAccessKey, dateStamp, region, service);
  const signature = await hmacHex(signingKey, stringToSign);

  return {
    url: buildUrl(config, path, query),
    headers: {
      ...allHeaders,
      Authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope}, SignedHeaders=${signedHeaderNames.join(';')}, Signature=${signature}`,
    },
    stringToSign,
    canonicalRequest,
  };
}

/**
 * URL’ni so‘rov parametrlari bilan imzolaydi (presigned GET/PUT) — pleyer va
 * brauzerdan to‘g‘ridan-to‘g‘ri yuklash shu havoladan foydalanadi.
 *
 * @returns {Promise<string>}
 */
export async function presignUrl(opts) {
  const {
    config,
    method = 'GET',
    key = '',
    query = {},
    expires = 3600,
    headers = {},
    when = new Date(),
  } = opts;
  const { region, service = 's3', accessKeyId } = config;
  const adate = amzDate(when);
  const dateStamp = adate.slice(0, 8);
  const path = objectPath(config, key);

  const signedHeaderNames = Object.keys({ host: hostOf(config.endpoint), ...lower(headers) }).sort();
  const q = {
    ...query,
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
    'X-Amz-Credential': `${accessKeyId}/${dateStamp}/${region}/${service}/aws4_request`,
    'X-Amz-Date': adate,
    'X-Amz-Expires': String(expires),
    'X-Amz-SignedHeaders': signedHeaderNames.join(';'),
  };

  const canonicalHeaders = signedHeaderNames
    .map(n => `${n}:${String(n === 'host' ? hostOf(config.endpoint) : headers[n]).trim()}\n`)
    .join('');

  const canonicalRequest = [
    method.toUpperCase(),
    canonicalUriPath(path),
    canonicalQuery(q),
    canonicalHeaders,
    signedHeaderNames.join(';'),
    'UNSIGNED-PAYLOAD',
  ].join('\n');

  const scope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = ['AWS4-HMAC-SHA256', adate, scope, await sha256Hex(canonicalRequest)].join('\n');
  const signingKey = await deriveSigningKey(config.secretAccessKey, dateStamp, region, service);
  const signature = await hmacHex(signingKey, stringToSign);

  return buildUrl(config, path, { ...q, 'X-Amz-Signature': signature });
}

/** Kalit → yo‘l: path-style (`/<bucket>/<key>`) yoki virtual-host (`/<key>`). */
export function objectPath(config, key) {
  const clean = String(key ?? '').replace(/^\/+/, '');
  return config.forcePathStyle === false ? `/${clean}` : `/${config.bucket}/${clean}`;
}

export function objectUrl(config, key) {
  return new URL(objectPath(config, key), config.endpoint).toString();
}

function buildUrl(config, path, query) {
  const base = new URL(config.endpoint);
  // Kanonik so‘rov YO‘LNING kodlangan ko‘rinishi bilan hisoblanadi — agar
  // URL’ga xom yo‘l solinsa, server kelgan yo‘lni o‘z kanonikiga qo‘yadi va
  // imzo urishmaydi (`SignatureDoesNotMatch`). `fetch` bo‘shliqni `%20` qilib
  // yuboradi, lekin `( ) ' ! *` ni o‘zgarishsiz qoldiradi — fayl nomlarida esa
  // ular juda ko‘p («dars (1).mp4»). Shuning uchun yo‘l shu yerda kodlanadi.
  const canonical = canonicalUriPath(path);
  // `URLSearchParams` bo‘shliqni `+` qilib beradi — SigV4 esa `%20` kutadi,
  // shuning uchun qator qo‘lda yig‘iladi (canonical so‘rov bilan bir xil).
  const qs = canonicalQuery(query);
  return `${base.protocol}//${base.host}${canonical}${qs ? `?${qs}` : ''}`;
}

function lower(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj ?? {})) out[k.toLowerCase()] = v;
  return out;
}

/**
 * Canonical query string: kalit bo‘yicha saralangan, RFC 3986 kodlangan.
 *
 * Saralash `localeCompare` bilan EMAS — SigV4 bayt tartibini kutadi, katta
 * harot esa `localeCompare`da kichigidan keyin keladi. Xato tartib `uploadId`
 * va `X-Amz-*` parametrlari bir so‘rovda turganda imzoni buzadi (server
 * `SignatureDoesNotMatch` qaytaradi, xabar esa sababsiz ko‘rinadi).
 */
export function canonicalQuery(query) {
  const pairs = [];
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v === undefined || v === null) continue;
    pairs.push([encodeRfc3986(k), encodeRfc3986(String(v))]);
  }
  pairs.sort((a, b) => (a[0] === b[0] ? (a[1] < b[1] ? -1 : 1) : a[0] < b[0] ? -1 : 1));
  return pairs.map(([k, v]) => `${k}=${v}`).join('&');
}

/** Muhitdan sozlamani o‘qiydi; to‘liq bo‘lmasa `null` (Supabase yo‘li qoladi). */
export function objectStoreConfig(env) {
  const get = k => (typeof env.get === 'function' ? env.get(k) : env[k]);
  const provider = (get('VIDEO_PROVIDER') ?? 'supabase').trim().toLowerCase();
  if (provider !== 'oracle' && provider !== 's3') return null;
  const endpoint = get('OBJECT_ENDPOINT');
  const bucket = get('OBJECT_BUCKET');
  const accessKeyId = get('OBJECT_ACCESS_KEY_ID');
  const secretAccessKey = get('OBJECT_SECRET_ACCESS_KEY');
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) return null;
  return {
    endpoint: endpoint.replace(/\/+$/, ''),
    region: (get('OBJECT_REGION') ?? 'us-east-1').trim(),
    bucket: bucket.trim(),
    accessKeyId: accessKeyId.trim(),
    secretAccessKey: secretAccessKey.trim(),
    service: 's3',
    forcePathStyle: (get('OBJECT_FORCE_PATH') ?? 'true') !== 'false',
  };
}

/* ------------------------------------------------------------------ amaliyot */

/** Obyektni o‘qish uchun muddatli havola (`downloadName` berilsa — saqlash nomi). */
export async function playbackUrl(config, key, { expires = 3600, downloadName = null, contentType = null } = {}) {
  const query = {};
  if (downloadName) query['response-content-disposition'] = `attachment; filename="${downloadName}"`;
  if (contentType) query['response-content-type'] = contentType;
  return presignUrl({ config, method: 'GET', key, query, expires });
}

/** Bir bo‘lakli yuklash (kichik fayllar va testlar uchun). */
export async function putObject(config, key, body, contentType = 'application/octet-stream') {
  const signed = await signRequest({
    config,
    method: 'PUT',
    key,
    headers: { 'content-type': contentType },
    payload: body,
  });
  return fetch(signed.url, { method: 'PUT', headers: signed.headers, body });
}

export async function headObject(config, key) {
  const signed = await signRequest({ config, method: 'HEAD', key, payloadHash: 'UNSIGNED-PAYLOAD' });
  return fetch(signed.url, { method: 'HEAD', headers: signed.headers });
}

export async function deleteObject(config, key) {
  const signed = await signRequest({ config, method: 'DELETE', key, payload: '' });
  return fetch(signed.url, { method: 'DELETE', headers: signed.headers });
}

/** Ko‘p bo‘lakli yuklashni boshlash — `UploadId` qaytadi. */
export async function createMultipartUpload(config, key, contentType = 'application/octet-stream') {
  const signed = await signRequest({
    config,
    method: 'POST',
    key,
    query: { uploads: '' },
    headers: { 'content-type': contentType },
    payload: '',
  });
  const res = await fetch(signed.url, { method: 'POST', headers: signed.headers });
  const text = await res.text();
  const uploadId = text.match(/<UploadId>([^<]+)<\/UploadId>/)?.[1] ?? null;
  return {
    status: res.status,
    ok: res.ok && !!uploadId,
    uploadId,
    text,
    error: res.ok ? (uploadId ? '' : 'Javobda UploadId yo‘q') : xmlError(text) || `CreateMultipartUpload ${res.status}`,
  };
}

/** Bo‘lak uchun muddatli PUT havolasi — brauzer faylni to‘g‘ri Oracle’ga yuboradi. */
export function partUploadUrl(config, key, uploadId, partNumber, expires = 900) {
  return presignUrl({
    config,
    method: 'PUT',
    key,
    query: { uploadId, partNumber: String(partNumber) },
    expires,
  });
}

/**
 * Bo‘laklarni server tomonidan sanaydi (S3 ListParts).
 *
 * Brauzer «hammasini yubordim» desa ham ishonmaymiz: yakunlash uchun har bir
 * bo‘lakning ETag’i kerak va uni faqat bucket bilan gaplashuvchi oladi.
 * Ro‘yxat 1000 tadan ortiq bo‘lsa `NextPartNumberMarker` bo‘yicha davom etadi.
 *
 * @returns {Promise<{ok: boolean, status: number, parts: Array<{partNumber:number, etag:string, size:number}>, error: string}>}
 */
export async function listParts(config, key, uploadId, { maxParts = 1000 } = {}) {
  const parts = [];
  let marker = 0;
  for (let page = 0; page < 10; page++) {
    const signed = await signRequest({
      config,
      method: 'GET',
      key,
      query: { uploadId, 'max-parts': String(maxParts), 'part-number-marker': String(marker) },
      payloadHash: 'UNSIGNED-PAYLOAD',
    });
    const res = await fetch(signed.url, { method: 'GET', headers: signed.headers });
    const text = await res.text();
    if (!res.ok) {
      return { ok: false, status: res.status, parts, error: xmlError(text) || `ListParts ${res.status}` };
    }
    for (const block of text.match(/<Part>[\s\S]*?<\/Part>/g) ?? []) {
      const partNumber = Number(block.match(/<PartNumber>(\d+)<\/PartNumber>/)?.[1]);
      const etag = block.match(/<ETag>([^<]*)<\/ETag>/)?.[1] ?? '';
      const size = Number(block.match(/<Size>(\d+)<\/Size>/)?.[1] ?? '0');
      if (Number.isInteger(partNumber) && etag) parts.push({ partNumber, etag: etag.trim(), size });
    }
    const truncated = /<IsTruncated>\s*true\s*<\/IsTruncated>/i.test(text);
    if (!truncated) return { ok: true, status: res.status, parts, error: '' };
    marker = Number(text.match(/<NextPartNumberMarker>(\d+)<\/NextPartNumberMarker>/)?.[1] ?? 0);
    if (!marker) return { ok: true, status: res.status, parts, error: '' };
  }
  return { ok: false, status: 200, parts, error: 'ListParts sahifalash chegarasi (10) tugadi' };
}

/**
 * Yuklashni yakunlash. `parts` — [{ etag, partNumber }] (tartibsiz bo‘lsa
 * ichkarida saralanadi: S3 ro‘yxatni tartibli kutadi).
 */
export async function completeMultipartUpload(config, key, uploadId, parts) {
  const sorted = [...parts].sort((a, b) => a.partNumber - b.partNumber);
  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>' +
    '<CompleteMultipartUpload>' +
    sorted
      .map(p => `<Part><PartNumber>${p.partNumber}</PartNumber><ETag>${xmlEscape(p.etag)}</ETag></Part>`)
      .join('') +
    '</CompleteMultipartUpload>';
  const signed = await signRequest({
    config,
    method: 'POST',
    key,
    query: { uploadId },
    headers: { 'content-type': 'application/xml' },
    payload: xml,
  });
  const res = await fetch(signed.url, { method: 'POST', headers: signed.headers, body: xml });
  const text = await res.text();
  return {
    status: res.status,
    ok: res.ok,
    text,
    error: res.ok ? '' : xmlError(text) || `CompleteMultipartUpload ${res.status}`,
    location: text.match(/<Location>([^<]+)<\/Location>/)?.[1] ?? null,
  };
}

export async function abortMultipartUpload(config, key, uploadId) {
  const signed = await signRequest({ config, method: 'DELETE', key, query: { uploadId }, payload: '' });
  return fetch(signed.url, { method: 'DELETE', headers: signed.headers });
}

/** S3 xato jismidagi `<Code>`/`<Message>` — foydalanuvchiga texnik qatorni
 *  ko‘rsatish uchun emas, log uchun (matn HTML/`&` bilan kelishi mumkin). */
export function xmlError(text) {
  const code = String(text?.match(/<Code>([^<]*)<\/Code>/)?.[1] ?? '').trim();
  const message = String(text?.match(/<Message>([^<]*)<\/Message>/)?.[1] ?? '').trim();
  if (!code && !message) return '';
  return [code, message].filter(Boolean).join(': ');
}

function xmlEscape(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
