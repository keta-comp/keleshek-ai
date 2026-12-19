import { Ionicons } from '@expo/vector-icons';
import { Linking, Pressable, Switch, Text, View } from 'react-native';
import { useEffect, useState } from 'react';
import { useT } from '@/i18n';
import {
  REMINDER_HOURS,
  readReminder,
  reminderPermission,
  sendTestReminder,
  setReminder,
  type ReminderKind,
} from '~/lib/notifications';
import { Pill } from '~/components/ui';
import { colors, font, space } from '~/lib/theme';

/**
 * Kunlik telefon eslatmasi. Talaba ilovasida sozlamalar ichida, ustoz
 * qobig'ida «Hisob» tabida ko'rinadi — ikkalasi bir xil matn va bir xil
 * `expo-notifications` navbatidan foydalanadi.
 */
export function ReminderCard({ kind }: { kind: ReminderKind }) {
  const t = useT();
  const [enabled, setEnabled] = useState(false);
  const [hour, setHour] = useState(20);
  const [granted, setGranted] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const prefs = readReminder();
    setEnabled(prefs.enabled);
    setHour(prefs.hour);
    void reminderPermission().then(setGranted);
  }, []);

  const hours = REMINDER_HOURS.includes(hour) ? REMINDER_HOURS : [...REMINDER_HOURS, hour].sort((a, b) => a - b);

  async function apply(next: { enabled?: boolean; hour?: number }) {
    setBusy(true);
    setNotice(null);
    const res = await setReminder(next, kind);
    setEnabled(res.prefs.enabled);
    setHour(res.prefs.hour);
    setGranted(res.granted);
    setBusy(false);
    if (!res.ok) setNotice(t('Bildirishnomaga ruxsat berilmagan — telefon sozlamalaridan yoqing.'));
  }

  async function test() {
    setBusy(true);
    setNotice(null);
    const ok = await sendTestReminder(kind);
    // Muvaffaqiyatsizlik ruxsatsizlikdan farq qiladi — holatni qayta o'qiymiz.
    const allowed = await reminderPermission();
    setGranted(allowed);
    setBusy(false);
    setNotice(
      ok
        ? t('Sinov xabarnomasi yuborildi — ekranning yuqorisida ko‘rinadi.')
        : allowed
          ? t('Xabar navbatga qo‘shilmadi — qayta urinib ko‘ring.')
          : t('Bildirishnomaga ruxsat berilmagan — telefon sozlamalaridan yoqing.'),
    );
  }

  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Ionicons name="notifications-outline" size={17} color={colors.violet600} />
        <Text style={[font.h3, { flex: 1 }]}>{t('Telefon eslatmasi')}</Text>
        <Switch
          value={enabled}
          onValueChange={value => void apply({ enabled: value })}
          disabled={busy}
          trackColor={{ true: colors.violet400, false: colors.violet200 }}
          thumbColor={colors.surface}
        />
      </View>
      {enabled ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {hours.map(h => (
            <Pill key={h} label={`${String(h).padStart(2, '0')}:00`} active={h === hour} onPress={() => void apply({ hour: h })} />
          ))}
        </View>
      ) : null}
      <Text style={font.tiny}>
        {enabled
          ? t('Kunlik vazifalar eslatmasi har kuni soat {hour}:00 da ekranning yuqorisidan chiqadi.', { hour: String(hour).padStart(2, '0') })
          : t('Yoqsangiz, ilova har kuni bir marta eslatib turadi — internet shart emas.')}
      </Text>
      {enabled && !granted ? (
        <Pressable onPress={() => void Linking.openSettings()} hitSlop={6}>
          <Text style={[font.small, { color: colors.warn, fontWeight: '800' }]}>
            {t('Ruxsat berilmagan — telefon sozlamalarini ochish')}
          </Text>
        </Pressable>
      ) : null}
      <Pressable onPress={() => void test()} disabled={busy} hitSlop={6}>
        <Text style={[font.small, { color: colors.violet700, fontWeight: '800' }]}>
          {busy ? t('Yuborilmoqda…') : t('Sinov xabarnomasini yuborish')} →
        </Text>
      </Pressable>
      {notice ? <Text style={[font.tiny, { color: granted ? colors.ok : colors.danger }]}>{notice}</Text> : null}
    </View>
  );
}
