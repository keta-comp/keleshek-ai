import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RestError } from './db.mjs';

const STORAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), 'storage');

function safePath(bucket, key) {
  const segments = String(key)
    .split('/')
    .map(s => s.trim())
    .filter(s => s && s !== '.' && s !== '..');
  if (!segments.length) throw new RestError(400, 'BAD_REQUEST', "Fayl yo'li bo'sh");
  const full = resolve(STORAGE_ROOT, bucket, ...segments);
  const root = resolve(STORAGE_ROOT, bucket);
  if (full !== root && !full.startsWith(root + sep)) throw new RestError(400, 'BAD_REQUEST', "Fayl yo'li bucketdan chiqadi");
  return full;
}

const err = (statusCode, error, message) =>
  new Response(JSON.stringify({ statusCode: String(statusCode), error, message }), {
    status: statusCode,
    headers: { 'content-type': 'application/json' },
  });

const json = (payload, status = 200) =>
  new Response(JSON.stringify(payload), { status, headers: { 'content-type': 'application/json' } });

export function createStorage(stack, secret) {
  if (!existsSync(STORAGE_ROOT)) mkdirSync(STORAGE_ROOT, { recursive: true });

  async function bucketInfo(id) {
    const { rows } = await stack.query('select id, name, public, file_size_limit, allowed_mime_types from storage.buckets where id = $1 or name = $1', [id]);
    return rows[0] ?? null;
  }

  async function readUpload(req) {
    const ctype = req.headers.get('content-type') ?? '';
    if (ctype.includes('multipart/form-data')) {
      const form = await req.formData();
      let file = null;
      let metadata = null;
      for (const [, value] of form.entries()) {
        if (value instanceof File || (value && typeof value === 'object' && 'arrayBuffer' in value && 'name' in value)) file = value;
        else if (typeof value === 'string' && value.startsWith('{')) metadata = value;
      }
      if (!file) throw new RestError(400, 'BAD_REQUEST', 'multipart tanasida fayl topilmadi');
      const buf = Buffer.from(await file.arrayBuffer());
      return { buf, contentType: file.type || 'application/octet-stream', filename: file.name ?? 'file', metadata };
    }
    const buf = Buffer.from(await req.arrayBuffer());
    return { buf, contentType: ctype.split(';')[0] || 'application/octet-stream', filename: 'file', metadata: req.headers.get('x-metadata') };
  }

  return {
    async handle(req, url, { role, claims }) {
      const path = url.pathname.replace(/^\/storage\/v1/, '');
      const method = (req.method ?? 'GET').toUpperCase();
      const parts = path.split('/').filter(Boolean).map(decodeURIComponent);

      // ------------------------------------------------------------- buckets
      if (parts[0] === 'bucket') {
        if (method === 'POST') {
          const body = await req.json();
          const id = String(body.id ?? body.name ?? '').trim();
          if (!id) return err(400, 'BAD_REQUEST', 'bucket id kerak');
          await stack.query(
            `insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
             values ($1,$2,$3,$4,$5) on conflict (id) do update set public = excluded.public`,
            [id, String(body.name ?? id), Boolean(body.public), body.file_size_limit ?? null, body.allowed_mime_types ?? null]
          );
          mkdirSync(resolve(STORAGE_ROOT, id), { recursive: true });
          return json({ name: id });
        }
        if (method === 'GET' && parts.length === 2) {
          const info = await bucketInfo(parts[1]);
          return info ? json(info) : err(404, 'NOT_FOUND', 'bucket topilmadi');
        }
        if (method === 'GET') {
          const { rows } = await stack.query('select id, name, public, created_at from storage.buckets order by created_at');
          return json(rows);
        }
      }

      if (parts[0] !== 'object') return err(404, 'NOT_FOUND', `Storage yoʻnalishi nomaʼlum: ${path}`);

      // --------------------------------------------- signed URL yaratish/olish
      if (parts[1] === 'sign' && method === 'POST') {
        const bucket = parts[2];
        const key = parts.slice(3).join('/');
        const body = await req.json().catch(() => ({}));
        const expiresIn = Number(body.expiresIn ?? 3600);
        const expires = Math.floor(Date.now() / 1000) + expiresIn;
        const token = createHmac('sha256', secret).update(`${bucket}/${key}:${expires}`).digest('hex');
        // storage-js bu qiymatni `${SUPABASE_URL}/storage/v1` oldiga qo‘shadi,
        // shuning uchun yo‘l `/storage/v1` siz, nisbiy qaytariladi.
        return json({ signedURL: `/object/sign/${bucket}/${key}?token=${token}&expires=${expires}` });
      }

      // Signed URL orqali oʻqish: huquq manbai — imzo va muddat, RLS emas.
      // (Supabase Storage ham shunday ishlaydi: token berilgan boʻlsa fayl
      // beriladi, aks holda 400/403.)
      const signedRead = parts[1] === 'sign' && (method === 'GET' || method === 'HEAD');
      if (signedRead) {
        const bucket = parts[2] ?? '';
        const key = parts.slice(3).join('/');
        const expires = Number(url.searchParams.get('expires') ?? 0);
        const given = Buffer.from(url.searchParams.get('token') ?? '', 'utf8');
        const want = Buffer.from(createHmac('sha256', secret).update(`${bucket}/${key}:${expires}`).digest('hex'), 'utf8');
        if (!expires || expires * 1000 < Date.now() || given.length !== want.length || !timingSafeEqual(given, want)) {
          return err(403, 'ACCESS_DENIED', 'Signed URL yaroqsiz yoki muddati oʻtgan');
        }
      }

      if (parts[1] === 'list' && method === 'POST') {
        const bucket = parts[2];
        const body = await req.json().catch(() => ({}));
        const prefix = String(body.prefix ?? '').replace(/^\/+|\/+$/g, '');
        const limit = Number(body.limit ?? 100);
        const offset = Number(body.offset ?? 0);
        const sortCol = body.search?.sortBy?.column ?? 'name';
        const asc = (body.search?.sortBy?.order ?? 'asc') !== 'desc';
        const { rows } = await stack.withRole(role, claims, tx =>
          tx.query(
            `select name, id, bucket_id, created_at, updated_at,
                    metadata->>'mimetype' as mimetype, (metadata->>'size')::bigint as size
             from storage.objects
             where bucket_id = $1 and ($2 = '' or name like $2 || '/%')
             order by name`,
            [bucket, prefix]
          )
        );
        // Supabase'dagi `list()` bitta darajani qaytaradi: papkalar alohida
        // yozuv (id yoʻq), fayllar esa leaf nomi bilan. Shu shaklni saqlaymiz.
        const folders = new Map();
        const files = [];
        for (const r of rows ?? []) {
          const rest = prefix ? r.name.slice(prefix.length + 1) : r.name;
          const slash = rest.indexOf('/');
          if (slash === -1) {
            files.push({
              name: rest,
              id: r.id,
              bucket_id: r.bucket_id ?? bucket,
              created_at: r.created_at,
              updated_at: r.updated_at,
              last_accessed_at: r.updated_at,
              metadata: { mimetype: r.mimetype, size: r.size === null ? null : Number(r.size) },
            });
            continue;
          }
          const folder = rest.slice(0, slash);
          const prev = folders.get(folder);
          if (!prev || new Date(r.updated_at) > new Date(prev.updated_at)) {
            folders.set(folder, { name: folder, id: null, updated_at: r.updated_at, created_at: r.created_at, last_accessed_at: r.updated_at, metadata: null });
          }
        }
        const entries = [...folders.values(), ...files];
        const pick = v => (sortCol === 'created_at' ? v.created_at : sortCol === 'updated_at' ? v.updated_at : v.name);
        entries.sort((a, b) => {
          const [x, y] = [pick(a), pick(b)];
          if (x === y) return 0;
          return (x > y ? 1 : -1) * (asc ? 1 : -1);
        });
        return json(entries.slice(offset, offset + limit));
      }

      if ((method === 'POST' || method === 'DELETE') && parts.length === 2) {
        // o'chirish ro'yxati: POST yoki DELETE /object/{bucket} { prefixes: [...] }
        // (supabase-js versiyasiga qarab ikkalasini ham yuboradi).
        const bucket = parts[1];
        const body = await req.json().catch(() => ({ prefixes: [] }));
        const prefixes = Array.isArray(body.prefixes) ? body.prefixes : [];
        const removed = [];
        for (const key of prefixes) {
          const res = await stack.withRole(role, claims, tx =>
            tx.query('delete from storage.objects where bucket_id = $1 and name = $2 returning name', [bucket, key])
          );
          if (res.rows?.length) {
            removed.push(`${bucket}/${key}`);
            try {
              rmSync(safePath(bucket, key), { force: true });
            } catch {
              /* fayl allaqachon yo'q */
            }
          }
        }
        return json(removed.map(name => ({ name, message: null })));
      }

      const wantPublic = parts[1] === 'public';
      const bucket = wantPublic || signedRead ? parts[2] : parts[1];
      const key = (wantPublic || signedRead ? parts.slice(3) : parts.slice(2)).join('/');

      // ---------------------------------------------------------- yuklash
      if (method === 'POST' && bucket && key) {
        const info = await bucketInfo(bucket);
        if (!info) return err(404, 'NOT_FOUND', `“${bucket}” bucket'i mavjud emas`);
        const { buf, contentType } = await readUpload(req);
        if (info.file_size_limit && buf.length > Number(info.file_size_limit)) {
          return err(413, 'PAYLOAD_TOO_LARGE', `Fayl hajmi ruxsat etilgan ${info.file_size_limit} baytdan katta`);
        }
        if (Array.isArray(info.allowed_mime_types) && info.allowed_mime_types.length && !info.allowed_mime_types.includes(contentType)) {
          return err(400, 'BAD_REQUEST', `“${contentType}” turdagi faylga ruxsat yoʻq (ruxsat etilgan: ${info.allowed_mime_types.join(', ')})`);
        }
        const id = randomUUID();
        const target = safePath(bucket, key);
        const owner = claims?.sub ?? null;
        const meta = JSON.stringify({
          size: buf.length,
          mimetype: contentType,
          etag: id,
          insertedAt: new Date().toISOString(),
          lastModified: new Date().toISOString(),
        });
        const res = await stack.withRole(role, claims, tx =>
          tx.query(
            `insert into storage.objects (id, bucket_id, name, owner, metadata)
             values ($1,$2,$3,$4,$5::jsonb)
             on conflict (bucket_id, name) do update set metadata = excluded.metadata, updated_at = now()
             returning id, name, bucket_id, created_at`,
            [id, info.id, key, owner, meta]
          )
        );
        if (!res.rows?.length) return err(403, 'ACCESS_DENIED', 'RLS policy faylni yozishga ruxsat bermadi');
        mkdirSync(dirname(target), { recursive: true });
        writeFileSync(target, buf);
        return json({ Key: `${info.id}/${key}`, Id: res.rows[0].id, Location: `${info.id}/${key}`, message: null }, 200);
      }

      // --------------------------------------------------------- o'qish
      if ((method === 'GET' || method === 'HEAD') && bucket && key) {
        const info = await bucketInfo(bucket);
        if (!info) return err(404, 'NOT_FOUND', `“${bucket}” bucket'i mavjud emas`);
        if (!wantPublic && !signedRead) {
          const row = await stack.withRole(role, claims, tx =>
            tx.query('select id from storage.objects where bucket_id = $1 and name = $2', [info.id, key])
          );
          if (!row.rows?.length) return err(400, 'error', 'Faylga kirish huquqi yoʻq (RLS)');
        } else if (wantPublic && !info.public) {
          return err(400, 'error', `“${bucket}” bucket'i ommaviy emas — signed URL kerak`);
        }
        const target = safePath(bucket, key);
        if (!existsSync(target)) return err(404, 'NOT_FOUND', 'Fayl topilmadi');
        const st = statSync(target);
        const meta = await stack.query(
          "select metadata->>'mimetype' as mimetype from storage.objects where bucket_id = $1 and name = $2 limit 1",
          [info.id, key]
        );
        return new Response(method === 'HEAD' ? null : createReadStream(target), {
          status: 200,
          headers: {
            'content-type': meta.rows?.[0]?.mimetype ?? 'application/octet-stream',
            'content-length': String(st.size),
            'cache-control': 'max-age=3600',
          },
        });
      }

      // ------------------------------------------------------ o'chirish
      if (method === 'DELETE' && bucket && key) {
        const res = await stack.withRole(role, claims, tx =>
          tx.query('delete from storage.objects where bucket_id = $1 and name = $2 returning name', [bucket, key])
        );
        if (!res.rows?.length) return err(400, 'error', "Fayl o'chirilmadi: topilmadi yoki huquq yo'q");
        try {
          rmSync(safePath(bucket, key), { force: true });
        } catch {
          /* diskdagi fayl allaqachon yo'q */
        }
        return json([{ id: res.rows[0].name, name: res.rows[0].name }]);
      }

      return err(404, 'NOT_FOUND', `Storage yoʻnalishi nomaʼlum: ${method} ${path}`);
    },
  };
}
