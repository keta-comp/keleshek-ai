/**
 * Reyestr dump'idan tanlangan OTMlar qatorlarini chiqaradi: yo'nalish
 * kodlari, nomlari, ta'lim shakli va grant o'rinlari. Maqsad — bazaga
 * qo'shiladigan dasturlar manbasini yozib qo'yish.
 */
import { readFileSync } from 'node:fs';

const WANT = process.argv.slice(2).join(' ') ||
  'jamoat xavfsizligi universiteti|soliq oliy maktabi|favqulodda vaziyatlar vazirligi akademiyasi|qarshi xalqaro tibbiyot';

const re = new RegExp(WANT, 'i');
const dataset = JSON.parse(readFileSync('local-stack/.egov-dataset-cache.json', 'utf8'));
const rows = dataset.filter(r => re.test(String(r.otm ?? '')));

const byName = new Map();
for (const r of rows) {
  if (!byName.has(r.otm)) byName.set(r.otm, []);
  byName.get(r.otm).push(r);
}

for (const [name, list] of byName) {
  const codes = [...new Set(list.map(r => r.dirid))];
  console.log(`\n${name}`);
  console.log(`  qatorlar: ${list.length}, noyiv yo'nalish kodlari: ${codes.length}`);
  for (const code of codes) {
    const rec = list.find(r => r.dirid === code);
    console.log(`  ${code}  ${rec.dirnm}  (grant: ${Math.max(...list.filter(r => r.dirid === code).map(r => Number(r.grant) || 0))})`);
  }
}
