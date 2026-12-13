import { RestError, quoteIdent, pgArrayLiteral } from './db.mjs';

/** `a,b,rel(x,y),alias:tbl(*)` — qavsichalar ichidagi vergullarni bo'lmasdan ajratadi. */
export function splitTop(input) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (const ch of input) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      if (cur.trim()) out.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const stripCast = name => {
  const idx = name.indexOf('::');
  return idx === -1 ? name : name.slice(0, idx);
};
const cleanHint = name => name.replace(/![\w.-]+/g, '');
const qualified = key => {
  const [schema, table] = key.split('.');
  return `${quoteIdent(schema)}.${quoteIdent(table)}`;
};

function resolveKey(stack, name) {
  const direct = `public.${name}`;
  if (stack.hasTable(direct)) return direct;
  if (stack.hasTable(name)) return name;
  for (const key of stack.columns.keys()) if (key.split('.')[1] === name) return key;
  throw new RestError(404, 'PGRST205', `“${name}” jadvali yoki ko'rinishi sxemada yo'q`);
}

function toManyOrder(stack, key) {
  const cols = stack.columnNames(key);
  if (cols.includes('order_index')) return '"order_index"';
  if (cols.includes('created_at')) return '"created_at"';
  const pk = stack.primaryKeys.get(key);
  if (pk?.length === 1) return quoteIdent(pk[0]);
  return null;
}

/**
 * Ustun ro'yxatini SQL'ga aylantiradi. Embed'lar korrelyatsiyalangan
 * subquery orqali: to-one → row_to_json, to-many → json_agg.
 */
export function buildColumns(stack, key, select, alias, depth = 0) {
  if (!select || !select.trim() || select.trim() === '*') {
    return stack.columnNames(key).map(c => `${alias}.${quoteIdent(c)}`).join(', ');
  }
  const out = [];
  for (const item of splitTop(select)) {
    if (item.includes('(')) {
      out.push(buildEmbed(stack, key, alias, item, depth));
      continue;
    }
    let name = null;
    let col = item;
    if (item.includes(':')) {
      const idx = item.indexOf(':');
      name = item.slice(0, idx).trim();
      col = item.slice(idx + 1).trim();
    }
    const clean = cleanHint(stripCast(col));
    if (clean === '*') {
      for (const c of stack.columnNames(key)) out.push(`${alias}.${quoteIdent(c)}`);
      continue;
    }
    if (!stack.columnNames(key).includes(clean)) {
      throw new RestError(400, 'PGRST400', `“${key}” jadvalida “${clean}” ustuni yo'q`);
    }
    out.push(name ? `${alias}.${quoteIdent(clean)} as ${quoteIdent(name)}` : `${alias}.${quoteIdent(clean)}`);
  }
  return out.join(', ');
}

function buildEmbed(stack, srcKey, srcAlias, item, depth = 0) {
  // Har bir chuqurlik o'z aliasiga ega bo'lmasa, ichki subquery tashqisinkini
  // yashiradi va korrelyatsiya o'z-o'ziga qaytadi (bo'sh natija).
  const emb = `e${depth + 1}`;
  let outName = null;
  let body = item;
  if (item.includes(':') && !item.slice(0, item.indexOf(':')).includes('(')) {
    const idx = item.indexOf(':');
    outName = item.slice(0, idx).trim();
    body = item.slice(idx + 1).trim();
  }
  const open = body.indexOf('(');
  const rawNameFull = (open === -1 ? body : body.slice(0, open)).trim();
  const rawName = cleanHint(rawNameFull).trim();
  const inner = open === -1 ? '' : body.slice(open + 1, body.lastIndexOf(')'));
  const tgtKey = resolveKey(stack, rawName);
  const label = outName ?? rawName;

  // PostgREST uslubidagi yo'naltirish: `profiles!courses_teacher_id_fkey(...)`
  // yoki `profiles!teacher_id(...)`. Ikki tashqi kalitli juftliklarda (masalan
  // `courses.teacher_id` va `courses.moderated_by`) ishorasiz tanlash
  // qaysidir ma'noda adashadi, shuning uchun uni hurmat qilamiz.
  const hints = [...rawNameFull.matchAll(/!([^!,()]+)/g)]
    .map(m => m[1].trim())
    .filter(h => h && h !== 'inner' && h !== 'outer');
  const pickRel = rels => {
    if (!rels.length) return null;
    for (const hint of hints) {
      const byConstraint = rels.find(r => r.constraint === hint);
      if (byConstraint) return byConstraint;
      const byColumn = rels.find(r => r.srcColumns.includes(hint) || r.tgtColumns.includes(hint));
      if (byColumn) return byColumn;
    }
    return rels[0];
  };
  const toOne = pickRel(stack.relations.filter(r => r.srcKey === srcKey && r.tgtKey === tgtKey));
  const toMany = pickRel(stack.relations.filter(r => r.srcKey === tgtKey && r.tgtKey === srcKey));
  if (!toOne && !toMany) {
    throw new RestError(400, 'PGRST200', `“${srcKey}” va “${tgtKey}” o'rtasida tashqi kalit yo'q`);
  }

  const cols = buildColumns(stack, tgtKey, inner, emb, depth + 1);
  if (toOne) {
    const cond = toOne.srcColumns
      .map((c, i) => `${srcAlias}.${quoteIdent(c)} = ${emb}.${quoteIdent(toOne.tgtColumns[i])}`)
      .join(' and ');
    return `(select row_to_json(${emb}) from (select ${cols} from ${qualified(tgtKey)} ${emb} where ${cond}) ${emb}) as ${quoteIdent(label)}`;
  }
  const cond = toMany.tgtColumns
    .map((c, i) => `${srcAlias}.${quoteIdent(c)} = ${emb}.${quoteIdent(toMany.srcColumns[i])}`)
    .join(' and ');
  const order = toManyOrder(stack, tgtKey);
  return `(select json_agg(row_to_json(${emb})) from (select ${cols} from ${qualified(tgtKey)} ${emb} where ${cond}${
    order ? ` order by ${emb}.${order}` : ''
  }) ${emb}) as ${quoteIdent(label)}`;
}

// ------------------------------------------------------------------ filtrlar
const OPERATORS = {
  eq: '=',
  gt: '>',
  gte: '>=',
  lt: '<',
  lte: '<=',
  like: 'like',
  ilike: 'ilike',
};

function asArrayLiteral(raw) {
  const inner = raw.replace(/^[{|[]/, '').replace(/[}| \]]$/, '');
  const items = inner
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
  return `{${items.map(i => `"${i.replace(/"/g, '\\"')}"`).join(',')}}`;
}

function filterExpr(stack, key, column, op, arg, params, alias, negate) {
  const cols = stack.columnNames(key);
  if (!cols.includes(column)) throw new RestError(400, 'PGRST400', `Nomaʼlum filtrlash ustuni: ${column}`);
  const target = `${alias}.${quoteIdent(column)}`;
  let expr;

  if (op === 'in') {
    const items = arg.replace(/^\((.*)\)$/, '$1');
    const parts = splitTop(items).map(p => p.replace(/^"|"$/g, ''));
    if (!parts.length) expr = 'false';
    else {
      const phs = parts.map(p => {
        params.push(p === 'null' ? null : p);
        return `$${params.length}`;
      });
      expr = `${target} in (${phs.join(', ')})`;
    }
  } else if (op === 'is') {
    expr = arg === 'null' ? `${target} is null` : arg === 'true' ? `${target} is true` : `${target} is false`;
  } else if (op === 'cs') {
    const info = (stack.columns.get(key) ?? []).find(c => c.column_name === column);
    if (info?.data_type === 'ARRAY') expr = `${target} @> ${JSON.stringify(asArrayLiteral(arg))}::text[]`;
    else expr = `${target} @> ${JSON.stringify(arg)}::jsonb`;
  } else if (op === 'cd') {
    expr = `${target} <@ ${JSON.stringify(asArrayLiteral(arg))}::text[]`;
  } else if (OPERATORS[op]) {
    params.push(arg === 'null' ? null : arg);
    expr = `${target} ${OPERATORS[op]} $${params.length}`;
  } else {
    throw new RestError(400, 'PGRST100', `Qo'llab-quvvatlanmaydigan operator: ${op}`);
  }
  return negate ? `not (${expr})` : expr;
}

function parseLogicTree(stack, key, raw, params, alias) {
  const kind = /^and\b/.test(raw) ? 'and' : 'or';
  const body = raw.slice(kind.length).trim().replace(/^\((.*)\)$/, '$1');
  const exprs = splitTop(body).map(token => {
    if (/^(and|or)\(/.test(token)) return parseLogicTree(stack, key, token, params, alias);
    const parts = token.split('.');
    let idx = 0;
    let negate = false;
    if (parts[0] === 'not') {
      negate = true;
      idx = 1;
    }
    const column = stripCast(parts[idx]);
    const op = parts[idx + 1] ?? 'eq';
    const arg = parts.slice(idx + 2).join('.');
    if (op === 'in') {
      return filterExpr(stack, key, column, 'in', parts.slice(idx + 1).join('.').replace(/^in\./, ''), params, alias, negate);
    }
    return filterExpr(stack, key, column, op, arg, params, alias, negate);
  });
  return `(${exprs.join(kind === 'or' ? ' or ' : ' and ')})`;
}

function parsePair(stack, key, rawKey, rawValue, params, alias) {
  let column = stripCast(rawKey);
  const dot = column.indexOf('.');
  if (dot !== -1) column = column.slice(0, dot);
  const value = rawValue;
  let negate = false;
  let rest = value;
  if (rest.startsWith('not.')) {
    negate = true;
    rest = rest.slice(4);
  }
  const sep = rest.indexOf('.');
  const op = sep === -1 ? 'eq' : rest.slice(0, sep);
  const arg = sep === -1 ? '' : rest.slice(sep + 1);
  return filterExpr(stack, key, column, op, arg, params, alias, negate);
}

export function buildWhere(stack, key, searchParams, params, alias = 't') {
  const exprs = [];
  for (const [rawKey, rawValue] of searchParams.entries()) {
    if (['select', 'order', 'limit', 'offset', 'on_conflict'].includes(rawKey)) continue;
    if (rawKey === 'and' || rawKey === 'or') {
      exprs.push(parseLogicTree(stack, key, rawKey + rawValue, params, alias));
      continue;
    }
    exprs.push(parsePair(stack, key, rawKey, rawValue, params, alias));
  }
  return exprs.length ? ` where ${exprs.join(' and ')}` : '';
}

function buildOrder(stack, key, orderParam) {
  if (!orderParam) return '';
  const cols = stack.columnNames(key);
  const terms = orderParam
    .split(',')
    .map(p => p.trim())
    .filter(Boolean)
    .map(p => {
      const bits = p.split('.');
      const column = stripCast(bits[0]);
      if (!cols.includes(column)) throw new RestError(400, 'PGRST400', `Tartiblash ustuni yo'q: ${column}`);
      const desc = bits.includes('desc');
      const nulls = bits.includes('nullsfirst') ? ' nulls first' : bits.includes('nullslast') ? ' nulls last' : '';
      return `t.${quoteIdent(column)} ${desc ? 'desc' : 'asc'}${nulls}`;
    });
  return terms.length ? ` order by ${terms.join(', ')}` : '';
}

function serialize(stack, key, column, value) {
  const info = (stack.columns.get(key) ?? []).find(c => c.column_name === column);
  if (value === undefined) return { skip: true };
  if (value === null) return { value: null };
  if (info?.data_type === 'ARRAY') {
    const arr = Array.isArray(value) ? value : String(value).split(',').map(s => s.trim()).filter(Boolean);
    return { value: asArrayLiteral(arr.map(String).join(',')) };
  }
  if (info && (info.udt_name === 'jsonb' || info.udt_name === 'json' || info.data_type === 'jsonb' || info.data_type === 'json')) {
    return { value: typeof value === 'string' ? value : JSON.stringify(value) };
  }
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return { value };
  if (Array.isArray(value) || (value && typeof value === 'object')) return { value: JSON.stringify(value) };
  return { value: String(value) };
}

async function readJson(req) {
  const text = await req.text();
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new RestError(400, 'PGRST102', 'JSON tanani ajratib boʻlmadi');
  }
}

/**
 * PostgREST `numeric`/`int8` ustunlarini JSON son sifatida qaytaradi, pg
 * protokoli esa ularni satr qaytaradi. Lokal shimda ham xuddi shu shakl
 * berilmasa, bitta ustun turli muhitda turlicha xatti-harakat qiladi.
 * 1700 = numeric, 20 = int8.
 */
const NUMERIC_OIDS = new Set([1700, 20]);

function typedRows(res) {
  const rows = res.rows ?? [];
  const fields = res.fields ?? [];
  const names = fields.filter(f => NUMERIC_OIDS.has(f.dataTypeID)).map(f => f.name);
  if (!names.length) return rows;
  return rows.map(row => {
    const next = { ...row };
    for (const name of names) {
      const v = next[name];
      if (typeof v !== 'string' || !v.trim() || !Number.isFinite(Number(v))) continue;
      const num = Number(v);
      if (v.includes('.') || Number.isSafeInteger(num)) next[name] = num;
    }
    return next;
  });
}

function json(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

function objectOrArray(rows, wantsObject, status = 200) {
  if (!wantsObject) return json(rows, status);
  if (rows.length === 1) return json(rows[0], status);
  return json(
    { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned', details: null, hint: null },
    406
  );
}

function emit(res, wantsObject, status = 200) {
  return objectOrArray(typedRows(res), wantsObject, status);
}

function assertColumns(cols, keys, table) {
  for (const k of keys) {
    if (!cols.includes(k)) throw new RestError(400, 'PGRST400', `“${table}” jadvalida “${k}” ustuni yoʻq`);
  }
}

async function functionInfo(stack, name) {
  const fnName = stripCast(name);
  const { rows } = await stack.query(
    `select n.nspname as schema,
            p.proname as name,
            coalesce(p.proargnames, '{}') as arg_names,
            coalesce((
              select array_agg(pg_catalog.format_type(rt.oid, null) order by o.ord)
                from unnest(p.proargtypes::oid[]) with ordinality as o(typ_oid, ord)
                join pg_type rt on rt.oid = o.typ_oid
            ), '{}') as arg_types,
            pg_catalog.format_type(p.prorettype, null) as returns,
            t.typtype as return_typtype
     from pg_proc p
     join pg_namespace n on n.oid = p.pronamespace
     join pg_type t on t.oid = p.prorettype
     where p.proname = $1 and n.nspname in ('public','extensions')
     order by (n.nspname = 'public') desc
     limit 1`,
    [fnName]
  );
  if (!rows.length) throw new RestError(404, 'PGRST202', `“${fnName}” funksiyasi topilmadi`);
  return rows[0];
}

async function handleRpc(stack, { role, claims }, req, rawName) {
  const name = decodeURIComponent(rawName);
  const info = await functionInfo(stack, name);
  const body = await req.text();
  const payload = body.trim() ? JSON.parse(body) : {};
  const args = info.arg_names ?? [];
  const params = [];
  let callArgs = '';

  if (args.length) {
    const given = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {};
    const positional = Array.isArray(payload) ? payload : null;
    const types = info.arg_types ?? [];
    const parts = [];
    args.forEach((arg, i) => {
      const value = positional ? positional[i] : given[arg];
      if (value === undefined) return;
      const sqlType = String(types[i] ?? '');
      // PostgREST: json/jsonb parametrlari har doim JSON koʻrinishida
      // uzatiladi (satr ham qoʻshtir belgilar bilan), massivlar esa PG massiv
      // literaliga aylanadi. Shu farq `text[]` bilan chaqiriladigan
      // funksiyalar uchun muhim.
      const asText =
        value === null
          ? null
          : /^(json|jsonb)$/.test(sqlType)
            ? JSON.stringify(value)
            : Array.isArray(value)
              ? pgArrayLiteral(value)
              : typeof value === 'object'
                ? JSON.stringify(value)
                : value;
      params.push(asText);
      parts.push(`${quoteIdent(arg)} := $${params.length}`);
    });
    callArgs = parts.join(', ');
  }

  const qualifiedFn = `${quoteIdent(info.schema)}.${quoteIdent(info.name)}`;
  const isScalar = info.return_typtype === 'b' || info.return_typtype === 'd';
  const sql = isScalar
    ? `select ${qualifiedFn}(${callArgs}) as ${quoteIdent(info.name)}`
    : `select * from ${qualifiedFn}(${callArgs})`;
  const res = await stack.withRole(role, claims, tx => tx.query(sql, params));
  if (info.returns === 'void') return new Response(null, { status: 204 });
  const rows = typedRows(res);
  if (isScalar || (rows.length === 1 && Object.keys(rows[0]).length === 1)) {
    const value = Object.values(rows[0] ?? {})[0] ?? null;
    return new Response(JSON.stringify(value), { status: 200, headers: { 'content-type': 'application/json' } });
  }
  return json(rows);
}

export async function handleRest(stack, { role, claims }, req, url) {
  const table = decodeURIComponent(url.pathname.replace(/^\/rest\/v1\/?/, ''));
  if (!table) throw new RestError(400, 'PGRST100', 'Jadval nomi koʻrsatilmadi');
  if (table.startsWith('rpc/')) return handleRpc(stack, { role, claims }, req, table.slice(4));
  const key = resolveKey(stack, table);
  const cols = stack.columnNames(key);
  const method = (req.method ?? 'GET').toUpperCase();
  const wantsObject = (req.headers.get('accept') ?? '').includes('pgrst.object');
  const prefer = (req.headers.get('prefer') ?? '').toLowerCase();
  const select = url.searchParams.get('select');

  if (method === 'GET' || method === 'HEAD') {
    const params = [];
    const where = buildWhere(stack, key, url.searchParams, params);
    const order = buildOrder(stack, key, url.searchParams.get('order'));
    let tail = '';
    if (url.searchParams.has('limit')) {
      params.push(Number(url.searchParams.get('limit')));
      tail += ` limit $${params.length}`;
    }
    if (url.searchParams.has('offset')) {
      params.push(Number(url.searchParams.get('offset')));
      tail += ` offset $${params.length}`;
    }
    const sql = `select ${buildColumns(stack, key, select, 't')} from ${qualified(key)} t${where}${order}${tail}`;
    const res = await stack.withRole(role, claims, tx => tx.query(sql, params));
    return emit(res, wantsObject);
  }

  if (method === 'OPTIONS') return new Response(null, { status: 204 });

  const body = await readJson(req);

  if (method === 'POST') {
    const input = Array.isArray(body) ? body : [body];
    if (!input.length) return json([], 201);
    for (const r of input) assertColumns(cols, Object.keys(r), table);
    const columns = [...new Set(input.flatMap(r => Object.keys(r)))];
    const params = [];
    const values = input
      .map(r => {
        const cells = columns.map(c => {
          const s = serialize(stack, key, c, r[c]);
          if (s.skip) return 'default';
          params.push(s.value);
          return `$${params.length}`;
        });
        return `(${cells.join(', ')})`;
      })
      .join(', ');

    let conflict = '';
    if (prefer.includes('merge-duplicates')) {
      const onCols = (url.searchParams.get('on_conflict') ?? '')
        .split(',')
        .map(c => c.trim())
        .filter(Boolean);
      const target = onCols.length ? onCols : stack.primaryKeys.get(key) ?? [];
      if (!target.length) throw new RestError(400, 'PGRST400', 'upsert uchun on_conflict koʻrsating');
      const updates = columns.filter(c => !target.includes(c));
      conflict = ` on conflict (${target.map(quoteIdent).join(', ')}) ${
        updates.length
          ? `do update set ${updates.map(c => `${quoteIdent(c)} = excluded.${quoteIdent(c)}`).join(', ')}`
          : 'do nothing'
      }`;
    }
    // RETURNING ichida korrelyatsiyalangan subquery bo'lmaydi — PostgREST kabi
    // avval CTE'ga yozib, keyin tashqaridan embed'lar bilan o'qiymiz.
    const insertSql = `insert into ${qualified(key)} (${columns.map(quoteIdent).join(', ')}) values ${values}${conflict} returning *`;
    const sql = prefer.includes('return=minimal')
      ? insertSql.replace(' returning *', '')
      : `with ins as (${insertSql}) select ${buildColumns(stack, key, select ?? '*', 't')} from ins t`;
    const res = await stack.withRole(role, claims, tx => tx.query(sql, params));
    return objectOrArray(typedRows(res), wantsObject, 201);
  }

  if (method === 'PATCH') {
    assertColumns(cols, Object.keys(body ?? {}), table);
    const entries = Object.entries(body ?? {});
    if (!entries.length) return json([], 200);
    const params = [];
    const sets = entries
      .map(([c, v]) => {
        const s = serialize(stack, key, c, v);
        params.push(s.value);
        return `${quoteIdent(c)} = $${params.length}`;
      })
      .join(', ');
    const where = buildWhere(stack, key, url.searchParams, params);
    const updateSql = `update ${qualified(key)} t set ${sets}${where} returning *`;
    const sql = prefer.includes('return=minimal')
      ? updateSql.replace(' returning *', '')
      : `with upd as (${updateSql}) select ${buildColumns(stack, key, select ?? '*', 't')} from upd t`;
    const res = await stack.withRole(role, claims, tx => tx.query(sql, params));
    return emit(res, wantsObject);
  }

  if (method === 'DELETE') {
    const params = [];
    const where = buildWhere(stack, key, url.searchParams, params);
    const deleteSql = `delete from ${qualified(key)} t${where} returning *`;
    const sql = prefer.includes('return=minimal')
      ? deleteSql.replace(' returning *', '')
      : `with del as (${deleteSql}) select ${buildColumns(stack, key, select ?? '*', 't')} from del t`;
    const res = await stack.withRole(role, claims, tx => tx.query(sql, params));
    return emit(res, wantsObject);
  }

  throw new RestError(405, 'PGRST100', `Nomaʼlum usul: ${method}`);
}
