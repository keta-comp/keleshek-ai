/**
 * Web `src/lib/utils.ts`dagi `toDateOnly()` bilan bir xil funksiya.
 * Mobil qatlam uni bevosita olmaydi: `utils.ts` `clsx` va `tailwind-merge`ni
 * import qiladi (faqat brauzer uchun) va Metro ularni Android bundle'iga
 * yura olmaydi — shu yerda faqat sana kesmasi qoladi.
 */
export function toDateOnly(value: string | null | undefined): string | null {
  if (!value) return null;
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(value);
  return m ? m[1] : value;
}

/**
 * Bugungi sana — `YYYY-MM-DD`, MAHALLIY vaqtda.
 * `toISOString()` UTC bilan kesadi: Toshkentda (UTC+5) tuni bilan 05:00gacha
 * u kechagi sanani beradi va bugungi muddatli vazifa «o‘tmagan» bo‘lib qoladi.
 */
export function localToday(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
