import { build } from 'esbuild';
import fs from 'node:fs';

await build({
  entryPoints: ['src/data/studyDirections.ts'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: '.cache/sd-audit.mjs',
  logLevel: 'error',
});
const { STUDY_DIRECTIONS: rows } = await import('../.cache/sd-audit.mjs');

const norm = s => String(s).toLowerCase().replace(/['ʻʼ’‘`\s.(),-]/g, '');
const lines = fs.readFileSync('.cache/fanlar.txt', 'utf8').split('\n');
const records = new Map();
let cur = null;
for (const raw of lines) {
  const line = raw.trim();
  const m = line.match(/^(\d{1,3})\./);
  if (m) {
    cur = { n: Number(m[1]), text: line.replace(/^\d{1,3}\.\s*/, '') };
    records.set(cur.n, cur);
  } else if (cur && line) cur.text += ' ' + line;
}

const seen = new Map();
let bad = 0;
let nameDiff = 0;
for (const r of rows) {
  const issues = [];
  if (!/^\d{8}$/.test(r.code)) issues.push('KOD 8 XONALI EMAS');
  if (seen.has(r.code)) issues.push(`DUPLIKAT (qator ${seen.get(r.code)})`);
  else seen.set(r.code, r.sourceRow);
  const rec = records.get(Number(r.sourceRow));
  if (!rec) issues.push('QATOR TOPILMADI');
  else {
    if (!rec.text.includes(r.code)) issues.push(`KOD YO'Q (pdf=${(rec.text.match(/\d{8}/) || ['?'])[0]})`);
    if (!norm(rec.text).includes(norm(r.fan1))) issues.push(`FAN1 '${r.fan1}' yo'q`);
    if (!norm(rec.text).includes(norm(r.fan2))) issues.push(`FAN2 '${r.fan2}' yo'q`);
    // Nom — PDF imlosi bilan solishtirish. Farq xato emas: PDFda harakat
    // belgilari tushirilgan (rule 2), shuning uchun imlo tiklangan qatorlar
    // bor. Shu sabab alohida sanaladi va `bad`ga kirmaydi.
    if (!norm(rec.text).includes(norm(r.name))) {
      nameDiff++;
      console.log(`~ ${r.code} nom farqi: seed="${r.name}" pdf="${rec.text.replace(/\d{8}/, '').trim().slice(0, 60)}"`);
    }
  }
  if (issues.length) bad++;
  console.log(
    [
      `${issues.length ? 'X' : ' '} ${r.code} t/r${r.sourceRow ?? '?'}`,
      `${r.name} [${r.fan1} · ${r.fan2}]`,
      issues.length ? `PDF: ${(rec?.text ?? '').slice(0, 100)} :: ${issues.join('; ')}` : '',
    ].filter(Boolean).join(' | '),
  );
}
const pdfCodes = new Set();
for (const rec of records.values()) for (const m of rec.text.matchAll(/\d{8}/g)) pdfCodes.add(m[0]);
const uncovered = [...pdfCodes].filter(c => !seen.has(c)).length;
console.log(
  `\nJami ${rows.length} qator, muammo ${bad}, nom farqi ${nameDiff}.` +
    `\nPDF: ${records.size} ta jadval qatori, ${pdfCodes.size} ta noyob kod — katalogda ${rows.length} tasi, qamilmagan ${uncovered} ta.` +
    `\nKatalogdagi kodlarning PDFda yoʻqlari: ${[...seen.keys()].filter(c => !pdfCodes.has(c)).length} ta (0 boʻlishi kerak).`,
);
