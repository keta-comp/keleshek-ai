/**
 * Fikr va tavsiyalar — o'quvchi (va ota-ona) uchun alohida sahifa.
 *
 * Sahifaning o'zi `StudentShellLayout` ichida: yon menyudan ochiladi.
 * Forma va ro'yxat `FeedbackPanel`da — o'qituvchi paneli ham shu
 * komponentdan foydalanadi, shuning uchun ikki joyda xilma-xil bo'lmaydi.
 */
import { useT } from '../i18n/hooks';
import FeedbackPanel from '../components/FeedbackPanel';

export default function Feedback() {
  const t = useT();
  return (
    <div className="space-y-6">
      <div className="clay clay-flat rounded-4xl bg-white p-6">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-keleshek-ink">
          {t('Fikr va tavsiyalar')}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-keleshek-muted">
          {t('Platforma nimasi yaxshi, nimasi noqulay — shu yerga yozing. O‘qilgan va javob berilgan murojaatlarni quyida ko‘rasiz.')}
        </p>
      </div>
      <FeedbackPanel />
    </div>
  );
}
