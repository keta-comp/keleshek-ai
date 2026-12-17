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
  line: 'rgba(124, 92, 255, 0.14)',
  surface: '#ffffff',
  canvas: '#f6f4ff',
  canvasAlt: '#efe9ff',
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

export const shadow: ViewStyle = Platform.select({
  ios: {
    shadowColor: 'rgb(44, 24, 96)',
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  android: { elevation: 3 },
  default: { boxShadow: '0 6px 14px rgba(44, 24, 96, 0.10)' } as ViewStyle,
}) as ViewStyle;

export const card: ViewStyle = {
  backgroundColor: colors.surface,
  borderRadius: radius.lg,
  padding: space.lg,
  borderWidth: 1,
  borderColor: colors.line,
  ...shadow,
};

/** Hafta kunlari — web `format.ts` dagi kabi qo'lda: ICU `uz-UZ` ishonchsiz. */
export const WEEKDAYS: Record<string, readonly string[]> = {
  uz: ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'],
  kaa: ['jeksenbi', 'dussembi', 'siysembi', 'to\'rtsembi', 'bessembi', 'juma', 'senbi'],
  ru: ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};
