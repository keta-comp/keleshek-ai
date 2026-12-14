/**
 * «Fikr va tavsiyalar» — `feedback_messages` migratsiyasi testi.
 *
 * Jonli bazaga TEGMAYDI: ishga tushirishdan oldin pgdata nusxasi olinadi.
 *   rm -rf local-stack/pgdata-fbtest && cp -r local-stack/pgdata local-stack/pgdata-fbtest
 *   KELESHEK_PGDATA=local-stack/pgdata-fbtest node local-stack/feedback-test.mjs
 *
 * Tekshiriladi: RLS chegaralari (anon/hech kim begona qatorni ko'rmaydi),
 * brauzerning holat/javob maydonlarini yaza olmasligi, server tomonidagi
 * validatsiya va spam chegarasi, admin funksiyalarining huquqi, javob
 * berilganda bildirishnoma yozilishi (va takrorlanmasligi).
 */
process.env.KELESHEK_PGDATA ??= 'local-stack/pgdata-fbtest';
const PORT = Number(process.env.KELESHEK_FB_PORT ?? 54397);

const results = [];
let group = '';
const sec = name => { group = name; };
const show = v => (typeof v === 'string' ? v : JSON.stringify(v));
const check = (name, cond, detail = '') => {
  results.push([cond ? 'ok' : 'FAIL', `${group} · ${name}`, show(detail ?? '').slice(0, 400)]);
  return cond;
};

const { startStack } = await import('./server.mjs');
const running = await startStack({ port: PORT, quiet: true });
const BASE = `http://127.0.0.1:${PORT}`;
const SERVICE = running.secret.serviceRoleKey;
const ANON = running.secret.anonKey;

async function req(method, path, { token, body, headers } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      apikey: ANON,
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(headers ?? {}),
    },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, ok: res.ok, data, text };
}
const rpc = (fn, args, token) => req('POST', `/rest/v1/rpc/${fn}`, { token, body: args ?? {} });
const sel = (table, query, token) => req('GET', `/rest/v1/${table}?${query}`, { token });
const first = r => (Array.isArray(r.data) ? r.data[0] : r.data);

let seq = 0;
async function makeUser(role = 'student', name = 'Test') {
  seq += 1;
  const email = `fb-${Date.now()}-${seq}@test.local`;
  const s = await req('POST', '/auth/v1/signup', {
    body: { email, password: 'Test-1234-5678', data: { role, full_name: name } },
  });
  const token = s.data?.access_token;
  if (role !== 'student' && token) {
    await req('POST', '/rest/v1/user_roles', {
      token: SERVICE,
      body: { user_id: s.data.user.id, role },
      headers: { prefer: 'return=minimal' },
    });
  }
  return { token, id: s.data?.user?.id, email };
}

const LONG = 'Reja sahifasida keyingi hafta kunlari ko‘rinmayapti, buni tuzatish kerak.';

try {
  const student = await makeUser('student', 'Aziza');
  const other = await makeUser('student', 'Bekzod');
  const teacher = await makeUser('teacher', 'Dilnoza');
  const admin = await makeUser('admin', 'Admin Test');

  check('test hisoblari yaratildi', [student, other, teacher, admin].every(u => u.token && u.id), {
    student: student.id, admin: admin.id,
  });

  // ================================================= 1. jadval va RLS holati
  sec('1. Jadval va RLS');
  const anonSel = await sel('feedback_messages', 'select=*', ANON);
  check('anon jadvalni oʻqiy olmaydi', anonSel.status !== 200 || (anonSel.data ?? []).length === 0, anonSel.status);
  const anonIns = await req('POST', '/rest/v1/feedback_messages', {
    token: ANON,
    body: { kind: 'fikr', message: LONG },
    headers: { prefer: 'return=representation' },
  });
  check('anon yaza olmaydi', anonIns.status !== 201, anonIns.status);
  const anonRpc = await rpc('submit_feedback', { p_kind: 'fikr', p_message: LONG }, ANON);
  check('anon submit_feedback rad etiladi', anonRpc.status !== 200 || anonRpc.data?.ok !== true, anonRpc.data);

  // ========================================================= 2. yuborish
  sec('2. Murojaat yuborish');
  const bad = await rpc('submit_feedback', { p_kind: 'fikr', p_message: 'qisqa' }, student.token);
  check('10 belgidan kam → too_short', bad.data?.error === 'too_short', bad.data);
  const badKind = await rpc('submit_feedback', { p_kind: 'admin', p_message: LONG }, student.token);
  check('nomaʼlum tur rad etildi', badKind.data?.error === 'bad_kind', badKind.data);

  const ok1 = await rpc('submit_feedback', { p_kind: 'xato', p_message: LONG, p_page: '/rejaim' }, student.token);
  check('murojaat qabul qilindi', ok1.data?.ok === true && !!ok1.data?.id, ok1.data);
  const row1 = first(await sel('feedback_messages', `id=eq.${ok1.data?.id}&select=*`, student.token));
  check('tur va matn saqlandi', row1?.kind === 'xato' && row1?.message === LONG, row1 && { kind: row1.kind });
  check('sahifa yo‘li saqlandi', row1?.page_path === '/rejaim', row1?.page_path);
  check('holat avtomatik yangi', row1?.status === 'yangi', row1?.status);
  check('javob maydonlari boʻsh', !row1?.admin_reply && !row1?.replied_at && !row1?.replied_by, row1 && [row1.admin_reply, row1.replied_at, row1.replied_by]);

  const dup = await rpc('submit_feedback', { p_kind: 'xato', p_message: LONG, p_page: '/rejaim' }, student.token);
  check('bir xil matn takrorlanmaydi', dup.data?.error === 'duplicate', dup.data);

  // ================================================= 3. begona qator ko'rinmaydi
  sec('3. Maxfiylik');
  const teacherRow = await rpc('submit_feedback', { p_kind: 'tavsiya', p_message: 'Kurslarga qo‘shimcha amaliy topshiriq qo‘shilsin.' }, teacher.token);
  check('oʻqituvchi murojaati yozildi', teacherRow.data?.ok === true, teacherRow.data);
  const mine = await sel('feedback_messages', 'select=id,user_id', student.token);
  const mineRows = Array.isArray(mine.data) ? mine.data : [];
  check('faqat oʻzini koʻradi', mineRows.length === 1 && mineRows[0].user_id === student.id, mineRows);
  const peek = await sel('feedback_messages', `id=eq.${teacherRow.data?.id}&select=*`, student.token);
  check('begona qatorni oʻqib boʻlmaydi', (peek.data ?? []).length === 0, peek.data);
  const otherList = await sel('feedback_messages', 'select=id', other.token);
  check('uchinchi foydalanuvchi uchun boʻsh', (otherList.data ?? []).length === 0, otherList.data);

  // ==================================== 4. holat/javobni brauzer yaza olmaydi
  sec('4. Brauzer yozolmaydigan maydonlar');
  const forged = await req('POST', '/rest/v1/feedback_messages', {
    token: student.token,
    body: { user_id: student.id, kind: 'fikr', message: LONG, status: 'javob', admin_reply: 'Men oʻzimga javob yozib qoʻydim' },
    headers: { prefer: 'return=representation' },
  });
  check('status= javob bilan INSERT rad etildi', forged.status !== 201, { status: forged.status, data: forged.text?.slice(0, 160) });
  const forged2 = await req('POST', '/rest/v1/feedback_messages', {
    token: student.token,
    body: { user_id: student.id, kind: 'fikr', message: LONG, replied_by: admin.id },
    headers: { prefer: 'return=representation' },
  });
  check('replied_by bilan INSERT rad etildi', forged2.status !== 201, forged2.status);
  const otherOwner = await req('POST', '/rest/v1/feedback_messages', {
    token: student.token,
    body: { user_id: other.id, kind: 'fikr', message: LONG },
    headers: { prefer: 'return=minimal' },
  });
  check('begona user_id bilan yozib boʻlmaydi', otherOwner.status !== 201, otherOwner.status);
  const patch = await req('PATCH', `/rest/v1/feedback_messages?id=eq.${ok1.data?.id}`, {
    token: student.token,
    body: { status: 'yopilgan' },
    headers: { prefer: 'return=representation' },
  });
  // RLS qatorni yashiradi: soʻrov «muvaffaqiyatli» boʻlishi mumkin, lekin
  // hech qanday qator oʻzgarmaydi — muhim boʻlgani shu.
  const patchedRows = Array.isArray(patch.data) ? patch.data : [];
  check('oʻz qatorini UPDATE qila olmaydi (0 ta qator)', patchedRows.length === 0, { status: patch.status, n: patchedRows.length });
  check('holat oʻzgarmadi', (await sel('feedback_messages', `id=eq.${ok1.data?.id}&select=status`, student.token)).data?.[0]?.status === 'yangi', 'status');

  // ================================================= 5. spam chegarasi
  sec('5. Soatlik chegara');
  const extra = [];
  for (let i = 0; i < 4; i += 1) {
    extra.push(await rpc('submit_feedback', { p_kind: 'fikr', p_message: `${LONG} (${i + 1})` }, student.token));
  }
  check('keyingi 4 tasi qabul qilindi', extra.every(r => r.data?.ok === true), extra.map(r => r.data?.error ?? 'ok'));
  const sixth = await rpc('submit_feedback', { p_kind: 'fikr', p_message: `${LONG} (keyingi)` }, student.token);
  check('bir soatda 5 tadan koʻpi rad etildi', sixth.data?.error === 'rate_limited', sixth.data);
  const teacherFree = await rpc('submit_feedback', { p_kind: 'fikr', p_message: 'Boshqa foydalanuvchiga chegara tegmasligi kerak.' }, teacher.token);
  check('chegara har foydalanuvchiga alohida', teacherFree.data?.ok === true, teacherFree.data);

  // ============================================== 6. admin huquqlari
  sec('6. Admin tomoni');
  const studentList = await rpc('admin_feedback_list', {}, student.token);
  check('oddiy foydalanuvchi admin roʻyxatini ola olmaydi', studentList.status !== 200 || studentList.data?.rows === undefined, studentList.text?.slice(0, 160));
  const studentUpdate = await rpc('admin_feedback_update', { p_id: ok1.data?.id, p_status: 'korildi', p_reply: null }, student.token);
  check('oddiy foydalanuvchi holat oʻzgartira olmaydi', studentUpdate.status !== 200 || studentUpdate.data?.ok !== true, studentUpdate.text?.slice(0, 160));
  const noRole = await rpc('admin_feedback_list', {}, other.token);
  check('roli boʻlmagan ham rad etadi', noRole.status !== 200 || noRole.data?.rows === undefined, noRole.status);

  const adminList = await rpc('admin_feedback_list', {}, admin.token);
  check('admin roʻyxatni oldi', Array.isArray(adminList.data?.rows) && adminList.data.rows.length > 0, adminList.status);
  check('jami sonlar toʻgʻri', adminList.data?.total === (adminList.data?.rows ?? []).length, { total: adminList.data?.total });
  const target = (adminList.data?.rows ?? []).find(r => r.id === ok1.data?.id);
  check('muallif ismi koʻrindi', target?.name === 'Aziza', target && { name: target.name });
  check('muallif roli koʻrindi', target?.role === 'student', target?.role);
  check('yangilar soni haqiqiy', typeof adminList.data?.counts?.yangi === 'number' && adminList.data.counts.yangi >= 6, adminList.data?.counts);
  const filtered = await rpc('admin_feedback_list', { p_kind: 'tavsiya' }, admin.token);
  check('tur boʻyicha filtr ishlaydi', (filtered.data?.rows ?? []).every(r => r.kind === 'tavsiya') && filtered.data.rows.length >= 1, filtered.data?.total);
  const searched = await rpc('admin_feedback_list', { p_q: 'amaliy topshiriq' }, admin.token);
  check('matn boʻyicha qidiruv ishlaydi', (searched.data?.rows ?? []).length === 1, searched.data?.total);
  const badFilter = await rpc('admin_feedback_list', { p_status: 'boshqa' }, admin.token);
  check('nomaʼlum filtr xato qaytarmaydi', badFilter.data?.rows !== undefined, badFilter.status);

  // ============================================ 7. javob + bildirishnoma
  sec('7. Javob berish');
  const before = await sel('notifications', `user_id=eq.${student.id}&select=id`, SERVICE);
  const upd = await rpc('admin_feedback_update', { p_id: ok1.data?.id, p_status: 'javob', p_reply: 'Rahmat, xato topildi va tuzatilmoqda.' }, admin.token);
  check('yangilandi', upd.data?.ok === true, upd.data);
  check('bildirishnoma yuborildi', upd.data?.notified === 1, upd.data);
  const after = await sel('notifications', `user_id=eq.${student.id}&order=created_at.desc&limit=1&select=kind,title,body,action_url`, SERVICE);
  const note = after.data?.[0];
  check('xabar matni javob bilan mos', note?.body === 'Rahmat, xato topildi va tuzatilmoqda.', note);
  check('xabar sahifaga olib boradi', note?.action_url === '/fikr', note?.action_url);
  const notifCount = await sel('notifications', `user_id=eq.${student.id}&select=id`, SERVICE);
  check('bitta xabar qoʻshildi', (notifCount.data ?? []).length === (before.data ?? []).length + 1, { before: before.data?.length, after: notifCount.data?.length });

  const seen = first(await sel('feedback_messages', `id=eq.${ok1.data?.id}&select=*`, student.token));
  check('holat javobga oʻtdi', seen?.status === 'javob', seen?.status);
  check('javob foydalanuvchiga koʻrindi', seen?.admin_reply === 'Rahmat, xato topildi va tuzatilmoqda.', seen?.admin_reply);
  check('replied_by admin', seen?.replied_by === admin.id, seen?.replied_by);
  check('replied_at toʻldi', !!seen?.replied_at, seen?.replied_at);

  const again = await rpc('admin_feedback_update', { p_id: ok1.data?.id, p_status: 'korildi', p_reply: 'Rahmat, xato topildi va tuzatilmoqda.' }, admin.token);
  check('takrorlangan javob xabar yubormaydi', again.data?.ok === true && again.data?.notified === 0, again.data);
  const badStatus = await rpc('admin_feedback_update', { p_id: ok1.data?.id, p_status: 'bitdi', p_reply: null }, admin.token);
  check('nomaʼlum holat rad etildi', badStatus.data?.error === 'bad_status', badStatus.data);
  const missing = await rpc('admin_feedback_update', { p_id: '00000000-0000-0000-0000-000000000000', p_status: 'yangi', p_reply: null }, admin.token);
  check('yoʻq qator → not_found', missing.data?.error === 'not_found', missing.data);

  // =============================================== 8. jurnal va tozalash
  sec('8. Audit');
  const log = await sel('activity_logs', `action=eq.feedback_manage&select=action,entity_type,metadata&order=created_at.desc&limit=1`, admin.token);
  const logRow = log.data?.[0];
  check('har bir yozuv jurnalga tushdi', !!logRow && logRow.entity_type === 'feedback_message', logRow ?? log.status);
  const teacherSeesOwn = await sel('feedback_messages', 'select=id,status', teacher.token);
  check('oʻqituvchi oʻz roʻyxatini koʻradi', (teacherSeesOwn.data ?? []).length >= 2, teacherSeesOwn.data?.length);
  const adminSeesAll = await sel('feedback_messages', 'select=id', admin.token);
  // 5 ta (oʻquvchi, 6-tasi rad etildi) + 2 ta (oʻqituvchi) = 7 ta qator.
  check('admin RLS orqali ham hammasini koʻradi', (adminSeesAll.data ?? []).length === 7, adminSeesAll.data?.length);
} finally {
  await running.close();
}

const failed = results.filter(([s]) => s === 'FAIL');
for (const [s, n, d] of results) {
  if (s === 'FAIL') console.log(`FAIL  ${n}${d ? ` → ${d}` : ''}`);
}
console.log(`\n${results.length - failed.length}/${results.length} tekshiruv oʻtdi.`);
process.exit(failed.length ? 1 : 0);
