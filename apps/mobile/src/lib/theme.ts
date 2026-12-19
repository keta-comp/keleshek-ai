/**
 * Web ilovadagi `--k-*` tokenlarining React Native ko'chirmasi — bir xil
 * brend, bir xil violet. Raqamlar RN o'lchov birligida (dp).
 */
import { Platform, type ViewStyle } from 'react-native';

export const colors = {
  violet900: '#2c1a6b',
  violet700: '#4b2fd6',
  violet600: '#5b3df5',
  violet: '#7c5cff',
  violet400: '#a08bff',
  violet200: '#d5c9ff',
  violet50: '#f3efff',
  ink: '#100a24',
  inkSoft: '#2a2340',
  muted: '#524c70',
  faint: '#8b86a8',
  line: 'rgba(124, 92, 255, 0.10)',
  surface: '#ffffff',
  // Fon deyarli oq: owner «dasturni oq qil» dedi. To'liq #fff emas — clay
  // kartochkalar oq fonda ko'tarilganligi ko'rinishi uchun ozgina sovuq tus
  // qoldiriladi, aks holda kartochka chegaralari yo'qoladi.
  canvas: '#f7f7fb',
  canvasAlt: '#ebeaf4',
  ok: '#12855c',
  okSoft: '#e4f7ee',
  warn: '#b25b00',
  warnSoft: '#fff2e0',
  danger: '#b3261e',
  gold: '#f0b429',
} as const;

export const gradient = {
  hero: [colors.violet600, colors.violet900] as const,
  accent: [colors.violet, colors.violet700] as const,
  xp: ['#8d5cff', '#4b2fd6'] as const,
};

export const radius = { sm: 12, md: 16, lg: 20, xl: 26, pill: 999 } as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;

export const font = {
  display: Platform.select({ ios: 'System', android: 'normal', default: 'normal' }),
  h1: { fontSize: 24, fontWeight: '800', color: colors.ink, letterSpacing: -0.4 },
  h2: { fontSize: 19, fontWeight: '800', color: colors.ink, letterSpacing: -0.3 },
  h3: { fontSize: 16, fontWeight: '700', color: colors.ink },
  body: { fontSize: 14.5, fontWeight: '500', color: colors.inkSoft, lineHeight: 21 },
  small: { fontSize: 13, fontWeight: '500', color: colors.muted, lineHeight: 18 },
  tiny: { fontSize: 11.5, fontWeight: '600', color: colors.faint },
  label: { fontSize: 12, fontWeight: '700', color: colors.muted, letterSpacing: 0.2 },
} as const;

/**
 * Claymorphism — vebdagi `.clay` retseptining React Native ko'chirmasi
 * (`src/index.css`). RN 0.79+ `boxShadow`ni iOS va Android'da ham CSS
 * sintaksisi bilan chizadi, shuning uchun uch platformada bitta qator yoziladi:
 * tepada ichki yorug'lik, pastda violet soyasi, ostida «clay ledge» va uzun
 * yumshoq tushish soyasi.
 */
const SHADOW_RGB = '44, 24, 96';
const LEDGE = 'rgba(226, 216, 250, 0.55)';

export const clay = {
  /** Kartochka yuzasi — clay-on-clay: fon bilan bir xil oila, ochrog'i. */
  surface: ['#ffffff', '#f8f6ff'] as const,
  tint: ['#f4f0ff', '#e9e3ff'] as const,
  inset: ['#e9e3fb', '#f6f3ff'] as const,
  edge: 'rgba(124, 92, 255, 0.10)',
  edgeTint: 'rgba(124, 92, 255, 0.16)',
  ledge: LEDGE,
  raised:
    'inset 0 2px 0 rgba(255, 255, 255, 1), ' +
    'inset 0 -3px 6px rgba(124, 92, 255, 0.07), ' +
    `0 4px 0 ${LEDGE}, ` +
    `0 22px 40px -22px rgba(${SHADOW_RGB}, 0.34)`,
  /** Bosilganda: ko'tarilish yo'qoladi, sirt ichkariga cho'kadi. */
  pressed:
    `inset 0 2px 5px rgba(${SHADOW_RGB}, 0.12), inset 0 -1px 0 rgba(255, 255, 255, 0.9)`,
  /** Botirg'ichdagi chuqurchilik (Progress traegi, chip fonlari). */
  groove: `inset 0 1px 3px rgba(${SHADOW_RGB}, 0.16), inset 0 -1px 0 rgba(255, 255, 255, 0.85)`,
  /** Kichik ko'tarilgan plitka: ikonka kvadratchalari, navbat chip'lari. */
  chip: 'inset 0 1px 0 rgba(255, 255, 255, 1), 0 3px 0 rgba(214, 201, 255, 0.75)',
  /** Rangli panellar ichidagi kichik bloklar ( GradientCard ustidagi plitkalar). */
  onColor: `inset 0 1px 0 rgba(255, 255, 255, 0.28), 0 6px 16px -10px rgba(${SHADOW_RGB}, 0.45)`,
} as const;

export const shadow: ViewStyle = { boxShadow: clay.raised };

export const card: ViewStyle = {
  backgroundColor: colors.surface,
  borderRadius: radius.lg,
  padding: space.lg,
  borderWidth: 1,
  borderColor: clay.edge,
  boxShadow: clay.raised,
};

/** Qo'lda yozilgan plitkalar uchun: xuddi shu sirt, lekin paddingi chaqiruvchida. */
export const clayCard: ViewStyle = {
  backgroundColor: colors.surface,
  borderRadius: radius.lg,
  borderWidth: 1,
  borderColor: clay.edge,
  boxShadow: clay.raised,
};

/** Bosish effektini berish uchun: `pressed` holatda cho'kadi. */
export const clayPressed: ViewStyle = {
  boxShadow: clay.pressed,
  transform: [{ translateY: 2 }],
};

/**
 * `TextInput` maydoni — ustoz ekranlaridagi barcha formalarda bir xil
 * (vebdagi `FIELD_CLS`ning RN ko'chirmasi). Annotatsiya yo'q: `ViewStyle`
 * `transform`i `TextStyle`niki bilan urishadi, literal esa ikkisiga ham tushadi.
 */
export const field = {
  borderRadius: radius.md,
  borderWidth: 1,
  borderColor: clay.edge,
  backgroundColor: colors.surface,
  padding: space.md,
  fontSize: 15,
  color: colors.ink,
} as const;

/**
 * `achievements.icon` ustuni veb ikonka nomlarini saqlaydi (`check`, `flame`…),
 * ular RN'da matn bo'lib chiqib qolmasligi uchun emoji'ga bog'lanadi.
 */
const BADGE_GLYPH: Record<string, string> = {
  check: '✅',
  flame: '🔥',
  flag: '🚩',
  target: '🎯',
  chart: '📈',
  trophy: '🏆',
  sparkles: '✨',
};

export function badgeGlyph(icon: string | null | undefined): string {
  if (!icon) return '🏅';
  if (BADGE_GLYPH[icon]) return BADGE_GLYPH[icon];
  return /[a-z]/i.test(icon) ? '🏅' : icon;
}

/** Hafta kunlari — web `format.ts` dagi kabi qo'lda: ICU `uz-UZ` ishonchsiz. */
export const WEEKDAYS: Record<string, readonly string[]> = {
  uz: ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'],
  kaa: ['jeksenbi', 'dussembi', 'siysembi', 'to\'rtsembi', 'bessembi', 'juma', 'senbi'],
  ru: ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};
