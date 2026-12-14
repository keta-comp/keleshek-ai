/**
 * PROD'dagi universitet rasmlarini tekshiradi: URL ishlaydimi (200 va
 * rasm MIME), aks holda kartochka sinib ko'rinadi. Hisob beradi, yozmaydi.
 */
const BASE = process.env.SUPABASE_URL || '';
const KEY = process.env.SUPABASE_ANON_KEY || '';
if (!BASE || !KEY) {
  console.error('SUPABASE_URL / SUPABASE_ANON_KEY kerak (.env* dan oling).');
  process.exit(1);
}
const qs = new URLSearchParams({
  select: 'slug,name,image,image_source_url',
  is_active: 'eq.true',
  'image': 'not.is.null',
  order: 'name.asc',
});
const res = await fetch(`${BASE}/rest/v1/universities?${qs}`, {
  headers: { apikey: KEY, authorization: `Bearer ${KEY}` },
});
if (!res.ok) {
  console.error('sanov xatosi', res.status);
  process.exit(1);
}
const rows = await res.json();
console.log('rasmli yozuvlar:', rows.length);

/** `public/universities/...` yo'llari nisbiy saqlanadi — sayt manziliga bog'lanadi. */
const SITE = process.env.SITE_URL || 'https://keleshek-ai.uz';
const absolute = url => new URL(url, SITE).toString();
const dead = [];
const ok = [];
for (const r of rows) {
  try {
    const head = await fetch(absolute(r.image), { method: 'GET', redirect: 'follow' });
    const type = head.headers.get('content-type') ?? '';
    if (!head.ok || !type.startsWith('image/')) dead.push(`${r.slug} :: HTTP ${head.status} ${type.slice(0, 40)} :: ${r.image.slice(0, 90)}`);
    else ok.push(head.status);
  } catch (e) {
    dead.push(`${r.slug} :: FETCH XATO ${String(e).slice(0, 60)} :: ${r.image.slice(0, 90)}`);
  }
  await new Promise(x => setTimeout(x, 120));
}
console.log('ishlaydigan:', ok.length, '| buzilgan:', dead.length);
for (const d of dead) console.log('  -', d);
