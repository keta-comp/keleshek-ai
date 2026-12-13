/**
 * Profil rasmi. Rasm bo'lmasa ism bosh harflari chiqadi — hech qachon
 * bo'sh doira qolmaydi.
 *
 * `gradient` maydoni chaqiruvchilar (Navbar) uzatishni to'xtatmagani uchun
 * saqlanadi: u endi faqat qo'shimcha utility sinf sifatida qo'shiladi,
 * doira fonining o'zi esa tekis (matte) token — gradient emas.
 */
export default function UserAvatar({
  src,
  name,
  className = '',
  gradient = '',
}: {
  src?: string | null;
  name: string;
  className?: string;
  gradient?: string;
}) {
  const base = 'flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-keleshek-purple-dark';
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  if (src) return <img src={src} alt="" className={`${base} object-cover ${className}`} />;
  return (
    <span
      className={`${base} ${gradient} font-bold text-white ${className}`}
    >
      {initials}
    </span>
  );
}
