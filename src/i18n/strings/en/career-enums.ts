/**
 * `careers.work_type`, `careers.demand` va `career_subjects.importance` qiymatlari — en.
 * Qo'lda yuritiladi: `scripts/i18n-content.mjs` `type` maydonini yig'maydi,
 * shuning uchun generatsiya qayta ishlaganda bu kalitlar yo'qolmaydi.
 */
export const careerEnums: Record<string, string> = {
  "Ijtimoiy xizmat": "Social services",
  "Texnik": "Technical",
  "Huquqiy": "Legal",
  "Ijodiy-texnik": "Creative-technical",
  "Iqtisodiy": "Economic",
  "Ijodiy": "Creative",
  // `careers.demand` va `career_subjects.importance` qiymatlari — qisqa skala.
  "yuqori": "High",
  "o'rta": "Medium",
  "past": "Low",
};
