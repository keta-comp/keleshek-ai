import { createServer } from 'node:http';
import { openStack, RestError } from './db.mjs';
import { createAuth, loadSecret, verifyJwt } from './auth.mjs';
import { handleRest } from './rest.mjs';
import { createStorage } from './storage.mjs';
import { loadFunctions, runFunction } from './functions.mjs';

const PORT = Number(process.env.KELESHEK_STACK_PORT ?? 54321);
const HOST = process.env.KELESHEK_STACK_HOST ?? '127.0.0.1';

const CORS_HEADERS = {
  'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,HEAD,OPTIONS',
  'access-control-max-age': '86400',
};

// Supabase mijozlari turli xil maxsus sarlavhalar yuboradi
// (`accept-profile`, `content-profile`, `x-client-info`, ...). Ro'yxatni
// qo'lda kengaytirish o'rniga preflight so'ragan sarlavhalarni qaytaramiz —
// PostgREST ham shunday qiladi.
function corsHeaders(origin, requestedHeaders) {
  const allowed = {
    'access-control-allow-headers': requestedHeaders || '*',
    ...CORS_HEADERS,
  };
  if (!origin || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) || origin === 'null') {
    return { 'access-control-allow-origin': origin ?? '*', ...allowed };
  }
  return allowed;
}

async function toRequest(req, url) {
  const method = (req.method ?? 'GET').toUpperCase();
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = Buffer.concat(chunks);
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) for (const v of value) headers.append(key, v);
    else if (value !== undefined) headers.set(key, String(value));
  }
  const init = { method, headers };
  if (body.length && method !== 'GET' && method !== 'HEAD') init.body = body;
  return new Request(url.toString(), init);
}

function resolveIdentity(req, secret, anonKey) {
  const bearer = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
  const apikey = (req.headers.get('apikey') ?? '').trim();
  for (const token of [bearer, apikey]) {
    if (!token) continue;
    if (token === anonKey) return { role: 'anon', claims: { role: 'anon' } };
    const claims = verifyJwt(token, secret);
    if (claims) return { role: claims.role === 'service_role' ? 'service_role' : 'authenticated', claims };
  }
  return { role: 'anon', claims: { role: 'anon' } };
}

function errorResponse(error) {
  if (error instanceof RestError) {
    return new Response(JSON.stringify({ code: error.code, message: error.message, details: error.details, hint: null }), {
      status: error.status,
      headers: { 'content-type': 'application/json' },
    });
  }
  const pgCode = error?.code ?? error?.cause?.code;
  const message = error?.message ?? 'Nomaʼlum xato';
  const MAP = {
    // Postgres 42501 ni ham RLS, ham guard trigger’lari beradi — sababni
    // almashtirmaslik uchun ikkalasi ham nomlanadi, asl xabar keyin keladi.
    42501: [403, '42501', 'Amaliyot rad etildi (RLS yoki guard triggeri)'],
    23505: [409, '23505', 'Takrorlanuvchi yozuv (unique constraint)'],
    23503: [400, '23503', "Bog'lanish buzildi (foreign key)"],
    23502: [400, '23502', 'Majburiy ustun boʻsh qoldi (not-null)'],
    23514: [400, '23514', 'Cheklovga mos kelmadi (check constraint)'],
    '22P02': [400, '22P02', "Qiymat turiga mos emas"],
    42883: [400, '42883', 'Funksiya topilmadi'],
  };
  const [status, code, friendly] = MAP[pgCode] ?? [400, pgCode ?? 'PGRST500', 'Soʻrov bajarilmadi'];
  return new Response(JSON.stringify({ code, message: `${friendly}: ${message}`, details: null, hint: null }), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

export async function startStack({ port = PORT, host = HOST, dataDir, reset = false, quiet = false } = {}) {
  const stack = await openStack({ dataDir, reset });
  const secretBundle = loadSecret();
  const auth = createAuth(stack, secretBundle.jwtSecret);
  const storage = createStorage(stack, secretBundle.jwtSecret);

  const env = {
    SUPABASE_URL: `http://${host}:${port}`,
    SUPABASE_ANON_KEY: secretBundle.anonKey,
    SUPABASE_SERVICE_ROLE_KEY: secretBundle.serviceRoleKey,
    SITE_ORIGIN: '*',
  };
  const { handlers, missing } = await loadFunctions({ env });

  const server = createServer(async (nodeReq, nodeRes) => {
    const url = new URL(nodeReq.url ?? '/', `http://${nodeReq.headers.host ?? `${host}:${port}`}`);
    const request = await toRequest(nodeReq, url);
    const identity = resolveIdentity(request, secretBundle.jwtSecret, secretBundle.anonKey);

    let response;
    try {
      if (request.method === 'OPTIONS') {
        // Preflight — manzilga qarab havola qilmasdan darhol javob beriladi.
        response = new Response(null, { status: 204 });
      } else if (url.pathname === '/' || url.pathname === '/health') {
        response = new Response(
          JSON.stringify({
            status: 'ok',
            engine: 'PostgreSQL (PGlite) — lokal',
            dataDir: stack.dataDir,
            migrations: stack.newlyApplied?.length ?? 0,
            tables: [...stack.columns.keys()].filter(k => k.startsWith('public.')).length,
            functions: [...handlers.keys()],
          }),
          { headers: { 'content-type': 'application/json' } }
        );
      } else if (url.pathname.startsWith('/auth/v1')) {
        response = await auth.handle(request, url, identity);
      } else if (url.pathname.startsWith('/rest/v1')) {
        response = await handleRest(stack, identity, request, url);
      } else if (url.pathname.startsWith('/storage/v1')) {
        response = await storage.handle(request, url, identity);
      } else if (url.pathname.startsWith('/functions/v1/')) {
        // Supabase'dagidek: slug — birinchi segment, undan keyingi yoʻl
        // (`/telegram-bot/digest`) funksiyaning oʻziga `req.url` orqali yetib
        // boradi. Avval butun yoʻl nom deb olinar, ichki yoʻnalishlar 501 berardi.
        const name = url.pathname.slice('/functions/v1/'.length).split('/')[0];
        response = await runFunction(handlers, name, request);
      } else {
        response = new Response(JSON.stringify({ code: 'NOT_FOUND', message: `Yoʻnalishi nomaʼlum: ${url.pathname}` }), {
          status: 404,
          headers: { 'content-type': 'application/json' },
        });
      }
    } catch (error) {
      if (!quiet) console.error('[stack]', url.pathname, error?.message ?? error);
      response = errorResponse(error);
    }

    const headers = new Headers(response.headers);
    for (const [k, v] of Object.entries(corsHeaders(nodeReq.headers.origin, nodeReq.headers['access-control-request-headers']))) {
      headers.set(k, v);
    }
    nodeRes.writeHead(response.status, Object.fromEntries(headers.entries()));
    if (request.method === 'HEAD' || !response.body) {
      nodeRes.end();
      return;
    }
    // Streaming (video) va oddiy JSON javoblari bir xil yo'l bilan chiqadi.
    const reader = response.body.getReader();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        nodeRes.write(value);
      }
    } catch {
      /* mijoz javobni yarim yo'ldan yopdi */
    }
    nodeRes.end();
  });

  await new Promise((res, rej) => {
    server.once('error', rej);
    server.listen(port, host, res);
  });

  return {
    stack,
    secret: secretBundle,
    env,
    functions: handlers,
    functionLoadErrors: missing,
    close: () =>
      new Promise(res => {
        server.closeAllConnections?.();
        server.close(async () => {
          await stack.close();
          res();
        });
      }),
  };
}
