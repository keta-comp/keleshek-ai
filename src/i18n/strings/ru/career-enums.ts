/**
 * `careers.work_type`, `careers.demand` va `career_subjects.importance` qiymatlari — ru.
 * Qo'lda yuritiladi: `scripts/i18n-content.mjs` `type` maydonini yig'maydi,
 * shuning uchun generatsiya qayta ishlaganda bu kalitlar yo'qolmaydi.
 */
export const careerEnums: Record<string, string> = {
  "Ijtimoiy xizmat": "Социальная сфера",
  "Texnik": "Технический",
  "Huquqiy": "Юридический",
  "Ijodiy-texnik": "Творческо-технический",
  "Iqtisodiy": "Экономический",
  "Ijodiy": "Творческий",
  // `careers.demand` va `career_subjects.importance` qiymatlari — qisqa skala.
  "yuqori": "Высокий",
  "o'rta": "Средний",
  "past": "Низкий",
};
