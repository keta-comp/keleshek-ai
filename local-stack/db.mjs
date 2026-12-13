import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PGlite } from '@electric-sql/pglite';

const here = dirname(fileURLToPath(import.meta.url));
export const ROOT = resolve(here, '..');
export const MIGRATIONS_DIR = join(ROOT, 'supabase', 'migrations');
export const BOOTSTRAP_SQL = readFileSync(join(here, 'bootstrap.sql'), 'utf8');
export const DATA_DIR = process.env.KELESHEK_PGDATA
  ? resolve(process.env.KELESHEK_PGDATA)
  : join(here, 'pgdata');

const LEDGER = 'supabase_migrations.schema_migrations';

/** So'rovlar ketma-ket bajariladi: PGlite bitta ulanishda ishlaydi. */
function createMutex() {
  let tail = Promise.resolve();
  return function withLock(fn) {
    const run = tail.then(fn, fn);
    tail = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  };
}

export function quoteIdent(name) {
  if (!/^[\w$]+$/.test(name)) throw new RestError(400, 'PGRST400', `Nomaʼlum identifikator: ${name}`);
  return `"${name}"`;
}

/**
 * Haqiqiy PostgREST RPC'dagi JSON massivni (`["uuid", ...]`) Postgres
 * array literaliga aylantiradi. Shunda `JSON.stringify` ishlatilsa
 * `malformed array literal` chiqadi — `uuid[]`/`text[]` parametrli
 * funksiylar (masalan `notify_users`) shu sababli chaqirilmay qolardi.
 */
export function pgArrayLiteral(items) {
  return `{${(items ?? [])
    .map(item => {
      if (item === null || item === undefined) return 'NULL';
      if (typeof item === 'number' || typeof item === 'boolean') return String(item);
      const text = String(item);
      return /[\s,{}"\\()]/.test(text) ? `"${text.replace(/["\\]/g, '\\$&')}"` : text;
    })
    .join(',')}}`;
}

export class RestError extends Error {
  constructor(status, code, message, extra) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = extra ?? null;
    this.hint = null;
  }
  toJSON() {
    return { code: this.code, message: this.message, details: this.details, hint: this.hint };
  }
}

export async function openStack({ dataDir = DATA_DIR, reset = false } = {}) {
  if (reset && existsSync(dataDir)) rmSync(dataDir, { recursive: true, force: true });
  if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true });

  const db = new PGlite({ dataDir });
  const lock = createMutex();

  const stack = {
    db,
    dataDir,
    lock,
    relations: null,
    columns: null,
    primaryKeys: null,
    close: () => db.close(),
  };

  stack.query = (sql, params) => db.query(sql, params);
  stack.exec = sql => db.exec(sql);

  /**
   * RLS haqiqiy kuchga kirishi uchun har bir so'rov tranzaksiya ichida
   * `SET LOCAL ROLE` bilan ochiladi va JWT claims GUC'iga yoziladi.
   */
  stack.withRole = (role, claims, fn) =>
    lock(() =>
      db.transaction(async tx => {
        if (claims) {
          await tx.query('select set_config($1, $2, true)', ['request.jwt.claims', JSON.stringify(claims)]);
        } else {
          await tx.query("select set_config('request.jwt.claims', '', true)");
        }
        await tx.query(`set local role ${quoteIdent(role)}`);
        stack.tx = tx;
        try {
          return await fn(tx, claims);
        } finally {
          stack.tx = null;
        }
      })
    );

  await migrate(stack, { reset });
  await introspect(stack);
  return stack;
}

export async function migrate(stack) {
  await stack.exec(`CREATE SCHEMA IF NOT EXISTS supabase_migrations;
CREATE TABLE IF NOT EXISTS supabase_migrations.schema_migrations (
  version text PRIMARY KEY,
  name text,
  inserted_at timestamptz NOT NULL DEFAULT now()
);`);

  await stack.exec(BOOTSTRAP_SQL);

  const files = readdirSync(MIGRATIONS_DIR)
    .filter(f => f.endsWith('.sql'))
    .sort();

  const applied = new Set(
    (await stack.query('select version from supabase_migrations.schema_migrations')).rows.map(r => r.version)
  );

  const done = [];
  for (const file of files) {
    const version = file.split('_')[0];
    if (applied.has(version)) continue;
    const sql = readFileSync(join(MIGRATIONS_DIR, file), 'utf8');
    try {
      await stack.exec(sql);
    } catch (err) {
      throw shortDbError(err, `Migratsiya bajarilmadi (${file})`);
    }
    await stack.query('insert into supabase_migrations.schema_migrations (version, name) values ($1, $2) on conflict do nothing', [
      version,
      file.replace(/\.sql$/, ''),
    ]);
    done.push(file);
  }

  const seedPath = join(ROOT, 'supabase', 'seed.sql');
  const seeded = (await stack.query('select 1 from supabase_migrations.schema_migrations where version = $1', ['seed'])).rows.length;
  if (!seeded && existsSync(seedPath)) {
    try {
      await stack.exec(readFileSync(seedPath, 'utf8'));
    } catch (err) {
      throw shortDbError(err, 'seed.sql bajarilmadi');
    }
    await stack.query('insert into supabase_migrations.schema_migrations (version, name) values ($1, $2) on conflict do nothing', ['seed', 'seed.sql']);
    done.push('seed.sql');
  }

  stack.newlyApplied = done;
  return done;
}

function shortDbError(err, context) {
  const detail = err?.detail ? ` — ${String(err.detail).slice(0, 400)}` : '';
  return new Error(`${context}: ${err?.message ?? err}${detail} [${err?.code ?? 'unknown'}]`);
}

/**
 * PostgREST o'rnini bosuvchi qatlam uchun sxema metama'lumoti: ustunlar,
 * asosiy kalitlar va tashqi kalit bog'lanishlari (embed'lar shu orqali).
 */
export async function introspect(stack) {
  const cols = await stack.query(`
    select table_schema, table_name, column_name, data_type, udt_name, is_nullable, column_default
    from information_schema.columns
    where table_schema in ('public','auth','storage')
    order by table_schema, table_name, ordinal_position
  `);

  stack.columns = new Map();
  for (const r of cols.rows) {
    const key = `${r.table_schema}.${r.table_name}`;
    if (!stack.columns.has(key)) stack.columns.set(key, []);
    stack.columns.get(key).push(r);
  }

  const pks = await stack.query(`
    select n.nspname as schema, c.relname as table_name, a.attname as column_name
    from pg_index i
    join pg_class c on c.oid = i.indrelid
    join pg_namespace n on n.oid = c.relnamespace
    join pg_attribute a on a.attrelid = c.oid and a.attnum = any(i.indkey)
    where i.indisprimary and n.nspname in ('public','auth','storage')
  `);
  stack.primaryKeys = new Map();
  for (const r of pks.rows) {
    const key = `${r.schema}.${r.table_name}`;
    if (!stack.primaryKeys.has(key)) stack.primaryKeys.set(key, []);
    stack.primaryKeys.get(key).push(r.column_name);
  }

  const fks = await stack.query(`
    select
      sn.nspname as src_schema,
      c.relname  as src_table,
      con.conname as conname,
      tgt.oid::regclass::text as target,
      array_agg(sa.attname order by k.ord) as src_columns,
      array_agg(ta.attname order by k.ord) as tgt_columns
    from pg_constraint con
    join pg_class c on c.oid = con.conrelid
    join pg_namespace sn on sn.oid = c.relnamespace
    join pg_class tgt on tgt.oid = con.confrelid
    cross join lateral unnest(con.conkey, con.confkey) with ordinality as k(srcattn, tgattn, ord)
    join pg_attribute sa on sa.attrelid = con.conrelid and sa.attnum = k.srcattn
    join pg_attribute ta on ta.attrelid = con.confrelid and ta.attnum = k.tgattn
    where con.contype = 'f' and sn.nspname in ('public','auth','storage')
    group by sn.nspname, c.relname, con.conname, tgt.oid
  `);

  stack.relations = fks.rows.map(r => ({
    constraint: r.conname,
    srcKey: `${r.src_schema}.${r.src_table}`,
    srcTable: r.src_table,
    srcColumns: r.src_columns,
    tgtKey: r.target.includes('.') ? r.target : `public.${r.target}`,
    tgtTable: r.target.split('.').pop(),
    tgtColumns: r.tgt_columns,
  }));

  stack.hasTable = key => stack.columns.has(key);
  stack.columnNames = key => (stack.columns.get(key) ?? []).map(c => c.column_name);
  stack.isToMany = (srcKey, tgtKey) => stack.relations.filter(r => r.srcKey === srcKey && r.tgtKey === tgtKey);
  stack.isToOne = (srcKey, tgtKey) => stack.relations.filter(r => r.tgtKey === srcKey && r.srcKey === tgtKey);
}

export function relPath(...parts) {
  return join(...parts);
}

export { pathToFileURL };
