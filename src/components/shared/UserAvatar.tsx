/**
 * Profil rasmi. Rasm bo'lmasa ism bosh harflari chiqadi — hech qachon
 * bo'sh doira qolmaydi.
 */
export default function UserAvatar({
  src,
  name,
  className = '',
  gradient = 'from-keleshek-purple-dark to-keleshek-purple-deep',
}: {
  src?: string | null;
  name: string;
  className?: string;
  gradient?: string;
}) {
  const base = 'flex shrink-0 items-center justify-center overflow-hidden rounded-full';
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
      className={`${base} bg-gradient-to-br ${gradient} font-bold text-white ${className}`}
    >
      {initials}
    </span>
  );
}
