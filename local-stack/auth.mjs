import { createHmac, randomBytes, pbkdf2Sync, timingSafeEqual, randomUUID } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RestError } from './db.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SECRET_FILE = join(HERE, 'dev-secret.json');
const JWT_TTL = 60 * 60 * 8; // 8 soat
const PBKDF2_ITERATIONS = 210_000;

/**
 * LOKAL DASTURLASH MUHITI: kalit shu papkadagi faylda turadi va ma'lumotlar
 * faqat shu kompyuterda. Bulutga ulganda haqiqiy GoTrue parol hishlari
 * (bcrypt) va maxfiy JWT kaliti server tomonida bo'ladi.
 */
function loadSecret() {
  if (existsSync(SECRET_FILE)) {
    try {
      return JSON.parse(readFileSync(SECRET_FILE, 'utf8'));
    } catch {
      /* qaytadan yaratamiz */
    }
  }
  const created = {
    jwtSecret: randomBytes(32).toString('hex'),
    anonKey: null,
    serviceRoleKey: null,
    createdAt: new Date().toISOString(),
  };
  const sign = payload => signJwt(payload, created.jwtSecret);
  created.anonKey = sign({ role: 'anon', iss: 'supabase', aud: 'anon', ref: 'local' });
  created.serviceRoleKey = sign({ role: 'service_role', iss: 'supabase', aud: 'service_role', ref: 'local' });
  writeFileSync(SECRET_FILE, JSON.stringify(created, null, 2));
  return created;
}

function b64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}
function b64urlJson(obj) {
  return b64url(JSON.stringify(obj));
}
function fromB64url(str) {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  return Buffer.from(str.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64').toString('utf8');
}

export function signJwt(payload, secret) {
  const header = b64urlJson({ alg: 'HS256', typ: 'JWT' });
  const body = b64urlJson(payload);
  const sig = b64url(createHmac('sha256', secret).update(`${header}.${body}`).digest());
  return `${header}.${body}.${sig}`;
}

export function verifyJwt(token, secret) {
  if (!token || token.split('.').length !== 3) return null;
  const [header, body, sig] = token.split('.');
  const expected = b64url(createHmac('sha256', secret).update(`${header}.${body}`).digest());
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const claims = JSON.parse(fromB64url(body));
    if (claims.exp && claims.exp * 1000 < Date.now()) return null;
    return claims;
  } catch {
    return null;
  }
}

export function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, 32, 'sha256');
  return `pbkdf2$sha256$${PBKDF2_ITERATIONS}$${salt.toString('base64')}$${hash.toString('base64')}`;
}

function verifyPassword(password, stored) {
  if (!stored) return false;
  const [scheme, algo, iterText, saltText, hashText] = String(stored).split('$');
  if (scheme !== 'pbkdf2' || !saltText || !hashText) return false;
  const expected = Buffer.from(hashText, 'base64');
  const actual = pbkdf2Sync(password, Buffer.from(saltText, 'base64'), Number(iterText) || PBKDF2_ITERATIONS, expected.length, algo === 'sha512' ? 'sha512' : 'sha256');
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

const USER_COLUMNS = `id, email, phone, encrypted_password, raw_user_meta_data, raw_app_meta_data, role, aud,
  email_confirmed_at, last_sign_in_at, created_at, updated_at`;

function publicUser(row) {
  return {
    id: row.id,
    aud: row.aud ?? 'authenticated',
    role: row.role ?? 'authenticated',
    email: row.email,
    phone: row.phone ?? null,
    email_confirmed_at: row.email_confirmed_at ?? new Date().toISOString(),
    phone_confirmed_at: null,
    last_sign_in_at: row.last_sign_in_at ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
    user_metadata: row.raw_user_meta_data ?? {},
    app_metadata: row.raw_app_meta_data ?? { provider: 'email', providers: ['email'] },
    identities: [],
    factors: [],
  };
}

export function createAuth(stack, secret) {
  const tokens = async (userRow, claimsExtra = {}) => {
    const now = Math.floor(Date.now() / 1000);
    const claims = {
      aud: 'authenticated',
      role: 'authenticated',
      sub: userRow.id,
      email: userRow.email,
      is_anonymous: false,
      iat: now,
      exp: now + JWT_TTL,
      ...claimsExtra,
    };
    const refresh = randomUUID();
    await stack.query('insert into auth.refresh_tokens (token, user_id) values ($1, $2) on conflict do nothing', [refresh, userRow.id]);
    return {
      access_token: signJwt(claims, secret),
      token_type: 'bearer',
      expires_in: JWT_TTL,
      expires_at: now + JWT_TTL,
      refresh_token: refresh,
      user: publicUser(userRow),
    };
  };

  const findUser = async (email) => {
    const { rows } = await stack.query(`select ${USER_COLUMNS} from auth.users where lower(email) = lower($1)`, [email]);
    return rows[0] ?? null;
  };

  async function readBody(req) {
    const text = await req.text();
    try {
      return text ? JSON.parse(text) : {};
    } catch {
      throw new RestError(400, 'AUTH_VALIDATION', 'Soʻrov tanasi JSON emas');
    }
  }

  const json = (payload, status = 200) =>
    new Response(JSON.stringify(payload), { status, headers: { 'content-type': 'application/json' } });

  return {
    secret,
    async handle(req, url, identity = {}) {
      const path = url.pathname.replace(/^\/auth\/v1/, '');
      const method = (req.method ?? 'GET').toUpperCase();

      // GoTrue admin API — faqat service_role kaliti bilan. Brauzer bu
      // yo'nalishga echa kira olmaydi (JWT `role` tekshiriladi).
      if (path.startsWith('/admin/')) {
        if (identity.role !== 'service_role') {
          return json({ error_code: 'bad_admin_token', msg: 'Admin amaliyoti uchun service_role kaliti kerak' }, 401);
        }
        const segments = path.split('/').filter(Boolean);
        // /admin/users/9b1... → '9b1...'; /admin/users → 'users'
        const target = segments.length > 2 ? segments[2] : null;

        if (segments[1] === 'users' && method === 'POST' && !target) {
          const body = await readBody(req);
          const email = String(body.email ?? '').trim().toLowerCase();
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
            return json({ code: 422, error_code: 'validation_failed', msg: "Elektron pochta manzili noto'g'ri" }, 422);
          }
          if (await findUser(email)) {
            return json({ code: 422, error_code: 'user_already_exists', msg: 'Bu elektron pochta allaqachon roʻyxatdan oʻtgan' }, 422);
          }
          const meta = body.user_metadata && typeof body.user_metadata === 'object' ? body.user_metadata : {};
          const appMeta = body.app_metadata && typeof body.app_metadata === 'object'
            ? body.app_metadata
            : { provider: 'email', providers: ['email'] };
          const password = String(body.password ?? '');
          // Admin yaratadi: `email_confirm` true bo'lsa tasdiqlangan sanaladi
          // (tashqi provayder emailsi tasdiqlangan — uni tekshirishning iloji yo'q).
          const confirmed = body.email_confirm === false ? null : new Date().toISOString();
          const { rows } = await stack.query(
            `insert into auth.users (email, encrypted_password, raw_user_meta_data, raw_app_meta_data, email_confirmed_at, last_sign_in_at)
             values ($1, $2, $3::jsonb, $4::jsonb, $5, now())
             returning ${USER_COLUMNS}`,
            [email, password ? hashPassword(password) : '', JSON.stringify({ ...meta, email }), JSON.stringify(appMeta), confirmed]
          );
          return json(publicUser(rows[0]), 200);
        }

        if (segments[1] === 'users' && target && target !== 'users' && method === 'GET') {
          const { rows } = await stack.query(`select ${USER_COLUMNS} from auth.users where id = $1`, [target]);
          if (!rows.length) return json({ code: 404, error_code: 'user_not_found', msg: 'Foydalanuvchi topilmadi' }, 404);
          return json({ user: publicUser(rows[0]) });
        }

        if (segments[1] === 'users' && target && target !== 'users' && method === 'PUT') {
          const body = await readBody(req);
          const { rows } = await stack.query(`select ${USER_COLUMNS} from auth.users where id = $1`, [target]);
          if (!rows.length) return json({ code: 404, error_code: 'user_not_found', msg: 'Foydalanuvchi topilmadi' }, 404);
          const current = rows[0];
          const params = [current.id];
          const sets = [];
          if (body.password) {
            params.push(hashPassword(String(body.password)));
            sets.push(`encrypted_password = $${params.length}`);
          }
          if (body.email) {
            params.push(String(body.email).trim().toLowerCase());
            sets.push(`email = $${params.length}`);
          }
          if (body.user_metadata && typeof body.user_metadata === 'object') {
            params.push(JSON.stringify({ ...(current.raw_user_meta_data ?? {}), ...body.user_metadata }));
            sets.push(`raw_user_meta_data = $${params.length}::jsonb`);
          }
          if (body.app_metadata && typeof body.app_metadata === 'object') {
            params.push(JSON.stringify({ ...(current.raw_app_meta_data ?? {}), ...body.app_metadata }));
            sets.push(`raw_app_meta_data = $${params.length}::jsonb`);
          }
          if (!sets.length) return json({ user: publicUser(current) });
          const { rows: updated } = await stack.query(
            `update auth.users set ${sets.join(', ')} where id = $1 returning ${USER_COLUMNS}`,
            params
          );
          return json({ user: publicUser(updated[0]) });
        }

        if (method === 'DELETE' && target && target !== 'users') {
          const { rows } = await stack.query('delete from auth.users where id = $1 returning id', [target]);
          if (!rows.length) return json({ error_code: 'not_found', msg: 'Foydalanuvchi topilmadi' }, 404);
          return json({ id: rows[0].id });
        }
        if (method === 'GET') {
          const page = Number(url.searchParams.get('page') ?? 1);
          const per = Math.min(Number(url.searchParams.get('per_page') ?? 50), 200);
          const { rows } = await stack.query(
            `select ${USER_COLUMNS} from auth.users order by created_at desc limit $1 offset $2`,
            [per, (page - 1) * per]
          );
          return json({ users: rows.map(publicUser), aud: 'service_role' });
        }
      }

      if (path === '/settings') {
        return json({
          // `google` lokal muhitda yoqilmagan: GoTrue'nin o'zi ham bunday
          // holatda false qaytaradi, shuning uchun sayt tugmani ko'rsatmaydi.
          external: { email: true, github: false, google: false },
          disable_signup: false,
          mailer_autoconfirm: true,
          autoconfirm: true,
        });
      }

      // Mijoz `signInWithOAuth` orqali shu yo'nalishga keladi. Lokal shimda
      // tashqi provayder yo'q — javob ochiq: «sozlanmagan», 404 emas.
      if (path === '/authorize') {
        return json({ code: 400, error_code: 'provider_not_configured', msg: 'Lokal muhitda tashqi kirish provayderi sozlanmagan' }, 400);
      }

      if (path === '/signup' && method === 'POST') {
        const body = await readBody(req);
        const email = String(body.email ?? '').trim().toLowerCase();
        const password = String(body.password ?? '');
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ code: 422, error_code: 'validation_failed', msg: "Elektron pochta manzili noto'g'ri" }, 422);
        if (password.length < 8) return json({ code: 422, error_code: 'weak_password', msg: 'Parol kamida 8 belgi boʻlishi kerak' }, 422);
        const existing = await findUser(email);
        if (existing) return json({ code: 422, error_code: 'user_already_exists', msg: 'Bu elektron pochta allaqachon roʻyxatdan oʻtgan' }, 422);

        const metadata = body.data && typeof body.data === 'object' ? body.data : {};
        // Migratsiyadagi handle_new_user() triggeri aynan shu metadata maydonlarini o'qiydi.
        const { rows } = await stack.query(
          `insert into auth.users (email, encrypted_password, raw_user_meta_data, email_confirmed_at, last_sign_in_at)
           values ($1, $2, $3::jsonb, now(), now())
           returning ${USER_COLUMNS}`,
          [email, hashPassword(password), JSON.stringify({ ...metadata, email })]
        );
        const user = rows[0];
        // GoTrue avtotasdiq rejimida javob YASSI bo'ladi: `access_token`,
        // `refresh_token`, `user`. @supabase/auth-js `hasSession()` shu uchta
        // maydonni tanada izlaydi — ular `{ ..., session }` ichiga qamalsa,
        // mijoz `session: null` deb hisoblaydi va ro'yxatdan o'tgan odam
        // kirgan bo'lmay qoladi.
        const session = await tokens(user);
        return json({ ...session, confirmed_at: new Date().toISOString() }, 200);
      }

      if (path.startsWith('/token') && method === 'POST') {
        const grant = url.searchParams.get('grant_type');
        const body = await readBody(req);
        if (grant === 'refresh_token') {
          const { rows } = await stack.query(
            `select u.${USER_COLUMNS.split(',').join(', u.')}
             from auth.refresh_tokens rt join auth.users u on u.id = rt.user_id
             where rt.token = $1 and rt.revoked = false`,
            [body.refresh_token ?? '']
          );
          if (!rows.length) return json({ code: 400, error_code: 'bad_refresh_token', msg: 'Sessiya muddati tugagan' }, 400);
          return json(await tokens(rows[0]));
        }
        const email = String(body.email ?? '').trim().toLowerCase();
        const user = await findUser(email);
        if (!user || !verifyPassword(String(body.password ?? ''), user.encrypted_password)) {
          return json({ code: 400, error_code: 'invalid_credentials', msg: 'Elektron pochta yoki parol notoʻgʻri' }, 400);
        }
        await stack.query('update auth.users set last_sign_in_at = now() where id = $1', [user.id]);
        return json(await tokens({ ...user, last_sign_in_at: new Date().toISOString() }));
      }

      if (path === '/user' && method === 'GET') {
        const claims = claimsOf(req, secret);
        if (!claims?.sub) return json({ code: 401, error_code: 'bad_jwt', msg: 'Sessiya yoʻq' }, 401);
        const { rows } = await stack.query(`select ${USER_COLUMNS} from auth.users where id = $1`, [claims.sub]);
        if (!rows.length) return json({ code: 401, error_code: 'user_not_found', msg: 'Foydalanuvchi topilmadi' }, 401);
        return json(publicUser(rows[0]));
      }

      if (path === '/user' && method === 'PUT') {
        const claims = claimsOf(req, secret);
        if (!claims?.sub) return json({ code: 401, error_code: 'bad_jwt', msg: 'Sessiya yoʻq' }, 401);
        const body = await readBody(req);
        const { rows } = await stack.query(`select ${USER_COLUMNS} from auth.users where id = $1`, [claims.sub]);
        if (!rows.length) return json({ code: 404, error_code: 'user_not_found', msg: 'Foydalanuvchi topilmadi' }, 404);
        const current = rows[0];
        let password = current.encrypted_password;
        if (body.password) {
          if (String(body.password).length < 8) return json({ code: 422, error_code: 'weak_password', msg: 'Parol kamida 8 belgi boʻlishi kerak' }, 422);
          password = hashPassword(String(body.password));
        }
        const meta = body.data && typeof body.data === 'object' ? { ...(current.raw_user_meta_data ?? {}), ...body.data } : current.raw_user_meta_data;
        const email = body.email ? String(body.email).toLowerCase() : current.email;
        const { rows: updated } = await stack.query(
          `update auth.users set encrypted_password = $2, raw_user_meta_data = $3::jsonb, email = $4
           where id = $1 returning ${USER_COLUMNS}`,
          [current.id, password, JSON.stringify(meta ?? {}), email]
        );
        return json(publicUser(updated[0]));
      }

      if (path === '/logout' && method === 'POST') {
        const claims = claimsOf(req, secret);
        if (claims?.sub) await stack.query('update auth.refresh_tokens set revoked = true where user_id = $1', [claims.sub]);
        return new Response(null, { status: 204 });
      }

      if (path === '/recover' && method === 'POST') {
        // Lokal muhitda elektron pochta yuborilmaydi — UI buni ochiq yozadi.
        return json({ message: 'Lokal rejimda elektron pochta yuborilmaydi. Parolni Sozlamalar sahifasidan oʻzgartiring.' }, 200);
      }

      if (path.startsWith('/verify')) {
        return json({ code: 400, error_code: 'flow_not_supported', msg: 'Lokal rejimda tasdiqlash havolasi ishlamaydi' }, 400);
      }

      return json({ code: 404, error_code: 'not_found', msg: `Auth yoʻnalishi nomaʼlum: ${method} ${path}` }, 404);
    },
  };
}

export function claimsOf(req, secret) {
  const header = req.headers.get('authorization') ?? '';
  const token = header.replace(/^Bearer\s+/i, '').trim();
  return token ? verifyJwt(token, secret) : null;
}

export { loadSecret };
