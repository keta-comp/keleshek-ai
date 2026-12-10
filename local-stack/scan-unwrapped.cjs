const fs = require('fs');
// Bir fayldagi t()/tr() ichiga olinmagan, o'zbekcha bo'lishi mumkin bo'lgan
// qatorlarni chizadi (tekshirish uchun, avtomatik almashtirmaydi).
const file = process.argv[2];
const raw = fs.readFileSync(file, 'utf8');
const CALL_RE = /\b(?:t|tr)\(\s*('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`)/g;
const stripped = raw.replace(CALL_RE, '');
const lines = stripped.split('\n');
const UZ = /\b(va|bilan|uchun|haqida|emas|mavjud|yuz|qayta|davom|savol|natija|kurs|talaba|o'quvchi|to'lov|sana|oylik|bepul|narx|tekshir|ishlash|qo'sh|sinf|kirish|qidir|yo'q|bor|haqiqiy|ma'lumot|imkoniyat|o'rin|bilan|keyin|oldingi|kelasi)\b/i;
const out = [];
lines.forEach((line, i) => {
  for (const m of line.matchAll(/('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")/g)) {
    const inner = m[1].slice(1, -1);
    if (inner.length < 3) continue;
    if (!/[a-zәәıǵńóúʻ'’]/i.test(inner)) continue;
    if (/^(\/|\w+:|#[0-9a-f]|px|py-|mt-|mb-|text-|bg-|flex|grid|-)/i.test(inner)) continue;
    const isUz = UZ.test(inner) || /[ʻʼ’]/.test(inner) || /-[sS]inf/.test(inner);
    if (!isUz) continue;
    out.push((i + 1) + ': ' + inner.slice(0, 110));
  }
  for (const m of line.matchAll(/>([^<>{}\n]*[ʻʼ’][^<>{}\n]*)</g)) out.push((i + 1) + ' JSX: ' + m[1].trim().slice(0, 110));
});
console.log(out.join('\n') || '(hech narsa topilmadi)');
console.log('--- jami: ' + out.length);
