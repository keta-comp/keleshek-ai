/**
 * Bildirishnomani so'rov tilida chiqarish.
 *
 * `notifications.title/body` — yozilgan paytdagi O'zbekcha matn (server
 * triggerlari shunday yozadi). Katalog qidiruvi butun satr bo'yicha aniq
 * moslik izlaydi: «Kursga yozildingiz: Matematika» kalit topmaydi va xabar
 * o'zbekcha qoladi. 20261218231000 har qatorga mashina-o'qiladigan
 * `template_key` + `params` beradi; bu modul o'sha kalitni shablonga
 * aylantiradi.
 *
 * Halollik: kalitsiz qator (admin e'loni, erkin javob) yoki parametri
 * yetishmaydigan shablon SAQLANGAN matn bilan chiqadi — tarjima deb taxmin
 * qilinmaydi. Shablonlar `t()` ichida literal yozilgan, aks holda
 * `i18n:audit` ularni ko'rmaydi va tarjimasi yo'qligini yashiradi.
 */
import type { TFn, Vars } from '../i18n';

export interface NoteShape {
  title: string | null;
  body: string | null;
  template_key?: string | null;
  params?: Record<string, string | number> | null;
}

export interface RenderedNote {
  title: string;
  body: string | null;
}

export function renderNote(note: NoteShape, t: TFn): RenderedNote {
  const storedTitle = note.title ?? '';
  const storedBody = note.body ? note.body : null;
  const p: Vars = { ...(note.params ?? {}) };
  const keepBody = () => (storedBody === null ? null : t(storedBody));
  // Parametr yo'q bo'lsa shablonni qo'llamaymiz: `{course}` o'rnida
  // figurali qator qolardi yoki noto'g'ri nom ko'rsatilardi.
  const has = (...keys: string[]) => keys.every(k => String(p[k] ?? '').trim() !== '');

  switch (note.template_key ?? '') {
    case 'welcome_student':
      return {
        title: has('name') ? t('Xush kelibsiz, {name}!', p) : storedTitle,
        body: t(
          'Kasb testini topshiring — taxminan 10–15 daqiqa. Javoblaringizga qarab qoʻshimcha aniqlovchi savollar ochiladi. Natijaga qarab AI mentor sizga mos kasblarni tanlab, oʻqish rejasini tuzib beradi.',
        ),
      };
    // Ikki eski davr matni — gaplar haqiqatan ham boshqacha, shuning uchun
    // alohida shablon (sarlavha bir xil, matn boshqa).
    case 'welcome_student_75':
      return {
        title: has('name') ? t('Xush kelibsiz, {name}!', p) : storedTitle,
        body: t(
          'Kasb testini topshiring — 75 savol, taxminan 10–15 daqiqa. Javoblaringizga qarab qoʻshimcha aniqlovchi savollar ochiladi. Natijaga qarab AI mentor sizga mos kasblarni tanlab, oʻqish rejasini tuzib beradi.',
        ),
      };
    case 'welcome_student_48':
      return {
        title: has('name') ? t('Xush kelibsiz, {name}!', p) : storedTitle,
        body: t('Kasb testini topshiring — 48 savol, taxminan 10 daqiqa. Natijaga qarab AI mentor sizga mos kasblarni tanlab, oʻqish rejasini tuzib beradi.'),
      };
    case 'welcome_teacher':
      return {
        title: t('Ustoz maydonchasiga xush kelibsiz'),
        body: t(
          'Kurs yaratib, darslarni joylashtiring. Administrator tasdiqlagach kurs katalogda koʻrinadi va oʻquvchilar yozila boshlaydi.',
        ),
      };
    case 'welcome_other':
      return {
        title: t('Hisobingiz yaratildi'),
        body: t(
          'Profilingizni toʻldiring — ism, sinf va yoʻnalish maʼlumotlari panelingizdagi boʻlimlarni toʻgʻri koʻrsatadi.',
        ),
      };
    case 'course_joined':
      // Holat kutilmagan: sarlavha tarjima qilinadi, matn o'zgartirilmagan holda.
      return { title: has('course') ? t('Kursga yozildingiz: {course}', p) : storedTitle, body: keepBody() };
    case 'enrolled_pending':
      return {
        title: has('course') ? t('Kursga yozildingiz: {course}', p) : storedTitle,
        body: t('Toʻlov tasdiqlangach barcha darslar ochiladi.'),
      };
    case 'enrolled_refunded':
      return {
        title: has('course') ? t('Kursga yozildingiz: {course}', p) : storedTitle,
        body: t('Toʻlov qaytarilgani uchun kursga kirish vaqtincha yopiq.'),
      };
    case 'enrolled_open':
      return {
        title: has('course') ? t('Kursga yozildingiz: {course}', p) : storedTitle,
        body: t('Darslarni boshlashga tayyor — progress shu boʻlimda saqlanadi.'),
      };
    case 'new_student':
      return {
        title: has('name') ? t('Yangi oʻquvchi: {name}', p) : storedTitle,
        body: has('course') ? t('{course} kursiga yozildi.', p) : keepBody(),
      };
    case 'new_lesson':
      // Matn — kurs nomi (xususiy nom), uni tarjima qilmaymiz.
      return { title: has('lesson') ? t('Yangi dars: {lesson}', p) : storedTitle, body: keepBody() };
    case 'lesson_added':
      return {
        title: has('lesson') ? t('Dars qoʻshildi: {lesson}', p) : storedTitle,
        body: has('course', 'n') ? t('{course} kursiga {n} oʻquvchiga xabar berildi.', p) : keepBody(),
      };
    case 'roadmap_ready':
      // Reja matni generatsiya tilida saqlanadi — bu yerda almayermiz.
      return { title: t('Oʻqish rejasi tayyor'), body: keepBody() };
    case 'stage_done':
      return {
        title: has('stage') ? t('Bosqich yakunlandi: {stage}', p) : storedTitle,
        body: has('plan') ? t('Keyingi qadamlar «{plan}» rejasi boʻyicha davom etadi.', p) : keepBody(),
      };
    case 'report_ai':
      return {
        title: t('AI tahlil natijasi tayyor'),
        body: has('summary')
          ? t('Kasb testi natijalaringiz asosida yangi xulosa shaklandi. {summary}', p)
          : keepBody(),
      };
    case 'report_rules':
      return {
        title: t('Yangi tahlil natijasi tayyor'),
        body: has('summary')
          ? t('Kasb testi natijalaringiz asosida yangi xulosa shaklandi. {summary}', p)
          : keepBody(),
      };
    case 'mentor_added':
      return {
        title: has('name') ? t('Yangi mentor qoʻshildi: {name}', p) : storedTitle,
        body: t('Mentorlar boʻlimida koʻrishingiz mumkin.'),
      };
    case 'mentor_added_note':
      // Matn — mentorning o'zi yozgan ta'rif.
      return { title: has('name') ? t('Yangi mentor qoʻshildi: {name}', p) : storedTitle, body: keepBody() };
    case 'university_updated':
      return {
        title: t('Saqlangan universitet maʼlumotlari yangilandi'),
        body: has('university')
          ? t('{university} sahifasidagi maʼlumotlar (qabul, kontrakt yoki grant) yangilandi.', p)
          : keepBody(),
      };
    case 'certificate_ready':
      return {
        title: t('Sertifikatingiz tayyor'),
        body:
          has('course', 'number')
            ? t('{course} kursini yakunladingiz. Raqam: {number}', p)
            : keepBody(),
      };
    case 'feedback_answered':
      // Javob — admin matni.
      return { title: t('Fikringizga javob berildi'), body: keepBody() };
    default:
      return { title: t(storedTitle), body: keepBody() };
  }
}
