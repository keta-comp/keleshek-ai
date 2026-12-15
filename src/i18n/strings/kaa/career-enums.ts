/**
 * `careers.work_type`, `careers.demand` va `career_subjects.importance` qiymatlari — kaa.
 * Qo'lda yuritiladi: `scripts/i18n-content.mjs` `type` maydonini yig'maydi,
 * shuning uchun generatsiya qayta ishlaganda bu kalitlar yo'qolmaydi.
 * Mohlabiy tasdiqlamagan: «Ijadıy» (ijodiy) va «Qoǵamlıq xızmeti» yozuvlari
 * lug'atda emas, shuning uchun tahrirdan o'tkazish belgilandi.
 */
export const careerEnums: Record<string, string> = {
  "Ijtimoiy xizmat": "Qoǵamlıq xızmeti",
  "Texnik": "Texnikalıq",
  "Huquqiy": "Huqıqıy",
  "Ijodiy-texnik": "Ijadıy-texnikalıq",
  "Iqtisodiy": "Iqtisadıy",
  "Ijodiy": "Ijadıy",
  // `careers.demand` va `career_subjects.importance` qiymatlari — qisqa skala.
  "yuqori": "Joqarı",
  "o'rta": "Ortasha",
  "past": "Tómengi",
};
