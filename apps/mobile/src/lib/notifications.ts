/**
 * Telefonga keladigan kunlik eslatma (heads-up — ekran yuqorisidan chiqadi).
 *
 * Push serveri YO'Q: `expo-notifications` lokal eslatmani telefonning o'zida
 * navbatga qo'yadi. Arzon va ishonchli yo'l — FCM/Expo push Huawei
 * telefonlarda (Google servislarisiz) yetib bormaydi, lokal eslatma esa
 * internet bo'lmasa ham ishlaydi. Matn shu paytda tarjima qilinadi:
 * navbatdagi xabar o'z matnini o'zida saqlaydi, til keyin o'zsada ilova
 * ochilganda `syncReminder()` qayta yozadi.
 */
import '../lib/storage';
import * as Notifications from 'expo-notifications';
import { tr } from '@/i18n';

const KEY = 'keleshek:mobile:reminder:v1';
export const CHANNEL_ID = 'keleshek';
const IDENTIFIER = 'keleshek-daily';

export type ReminderPrefs = { enabled: boolean; hour: number };
export type ReminderKind = 'student' | 'teacher';

const DEFAULTS: ReminderPrefs = { enabled: false, hour: 20 };
const HOURS = [7, 9, 12, 16, 19, 20, 21] as const;

/** Tanlash uchun soatlar — ro'yxat tashqarisidagi soat ham saqlanadi. */
export const REMINDER_HOURS: readonly number[] = HOURS;

function texts(kind: ReminderKind) {
  return kind === 'teacher'
    ? {
        title: tr('Ustoz paneli'),
        body: tr('Kurslaringiz va oʻquvchilar holatini bir koʻrib chiqing.'),
      }
    : {
        title: tr('Bugungi reja'),
        // Vazifa bor-yoʻqligini bilmaymiz (eslatma serverga chiqmaydi) —
        // shuning uchun «kútmekte» demaymiz, chaqiramiz.
        body: tr('Bugungi vazifalaringizni bir koʻrib chiqing.'),
      };
}

export function readReminder(): ReminderPrefs {
  try {
    const raw = globalThis.localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<ReminderPrefs>;
    const hour = Number(parsed.hour);
    return {
      enabled: parsed.enabled === true,
      hour: Number.isFinite(hour) && hour >= 0 && hour <= 23 ? Math.round(hour) : DEFAULTS.hour,
    };
  } catch {
    return DEFAULTS;
  }
}

function writeReminder(prefs: ReminderPrefs) {
  try {
    globalThis.localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    /* saqlagich ishlamasa — eslatma shu sessiyada qoladi */
  }
}

let handlerInstalled = false;

/** Ilova oldinda turganda ham xabar yuqoridan chiqadi (banner + ro'yxat). */
function installHandler() {
  if (handlerInstalled) return;
  handlerInstalled = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureChannel() {
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: tr('KELESHEK AI eslatmalari'),
    description: tr('Kunlik vazifa eslatmalari shu kanal orqali keladi.'),
    // MAX — «heads-up»: telefon ekranning yuqorisidan ko'rsatadi.
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 220, 140, 220],
    lightColor: '#5b3df5',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  }).catch(() => {
    /* web preview'da kanal yo'q — xato sanalmaydi */
  });
}

export async function reminderPermission(): Promise<boolean> {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

async function askPermission(): Promise<boolean> {
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

async function clearScheduled() {
  await Notifications.cancelScheduledNotificationAsync(IDENTIFIER).catch(() => {});
}

/**
 * Navbatdagi eslatmani sozlangan holatga keltiradi: o'chiq bo'lsa olib
 * tashlaydi, yoniq bo'lsa til/soat bo'yicha qayta yozadi. Ilova ochilganda
 * chaqiriladi — shuning uchun til almashgandan keyin ham matn yangilanadi.
 */
export async function syncReminder(kind: ReminderKind) {
  installHandler();
  await ensureChannel();
  await clearScheduled();
  const prefs = readReminder();
  if (!prefs.enabled || !(await reminderPermission())) return;
  const { title, body } = texts(kind);
  await Notifications.scheduleNotificationAsync({
    identifier: IDENTIFIER,
    content: { title, body, sound: 'default' },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      channelId: CHANNEL_ID,
      hour: prefs.hour,
      minute: 0,
    },
  }).catch(() => {});
}

/** Yoqish/o'chirish va soatni saqlaydi; yoqqanda ruxsat so'raydi. */
export async function setReminder(next: Partial<ReminderPrefs>, kind: ReminderKind) {
  const current = readReminder();
  const merged: ReminderPrefs = { ...current, ...next };
  if (merged.enabled && !current.enabled) {
    const granted = (await reminderPermission()) || (await askPermission());
    if (!granted) return { ok: false, granted: false, prefs: current };
  }
  writeReminder(merged);
  await syncReminder(kind);
  return { ok: true, granted: await reminderPermission(), prefs: merged };
}

/** «Sinab ko'rish»: xabar darhol yuqoridan chiqadi — soatni kutish shart emas. */
export async function sendTestReminder(kind: ReminderKind) {
  installHandler();
  await ensureChannel();
  if (!(await reminderPermission()) && !(await askPermission())) return false;
  const { title, body } = texts(kind);
  // `true` — xabar haqiqatan navbatga qo'shildi. `.catch(() => {})` bilan
  // qaytsa, UI «yuborildi» deb yolg'on aytgan bo'lardi.
  return Notifications.scheduleNotificationAsync({
    content: { title, body, sound: 'default' },
    // `channelId` trigger'da: `null` trigger kanalni aytolmaydi, xabar
    // ilova sozlamasidagi kanalga tushadi.
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      channelId: CHANNEL_ID,
      seconds: 1,
      repeats: false,
    },
  }).then(() => true).catch(() => false);
}
