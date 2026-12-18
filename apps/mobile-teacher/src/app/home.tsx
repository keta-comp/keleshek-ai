import { Redirect } from 'expo-router';

/**
 * Talaba ilovasida kirishdan keyin `/home` ga yo'naltiriladi. Ustoz qobig'ida
 * bosh sahifa — panelning o'zi. Bu fayl bo'lmasa «Unmatched Route» ekranni
 * qotdiradi (expo-router'da nomlashgan Screen ham kerak).
 */
export default function HomeRedirect() {
  return <Redirect href="/teaching" />;
}
