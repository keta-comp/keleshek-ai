import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { formatDayMonth, formatMonth, useT } from '@/i18n';
import { loadMonthReport, shiftMonth, type MonthReport } from '~/lib/monthReport';
import { Card, Empty, GradientCard, Header, Pill } from '~/components/ui';
import { colors, font, radius, space } from '~/lib/theme';

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={{ fontSize: 21, fontWeight: '900', color: colors.ink, letterSpacing: -0.4 }}>{value}</Text>
      <Text style={font.tiny}>{label}</Text>
    </View>
  );
}

function Delta({ current, previous, label }: { current: number; previous: number; label: string }) {
  const t = useT();
  if (previous <= 0) return <Text style={font.tiny}>{t('Oʻtgan oyda yozuv yoʻq')}</Text>;
  const diff = current - previous;
  if (diff === 0) return <Text style={font.tiny}>{t('Oʻtgan oy bilan bir xil')}</Text>;
  const up = diff > 0;
  return (
    <Text style={[font.tiny, { color: up ? colors.ok : colors.warn, fontWeight: '800' }]}>
      {up ? '↑' : '↓'} {Math.abs(diff)} {label}
    </Text>
  );
}

export default function MonthlyScreen() {
  const t = useT();
  const [key, setKey] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [report, setReport] = useState<MonthReport | null>(null);
  const [busy, setBusy] = useState(true);

  const load = useCallback((monthKey: string) => {
    setBusy(true);
    void loadMonthReport(monthKey).then(r => {
      setReport(r);
      setBusy(false);
    });
  }, []);

  useFocusEffect(
    useCallback(() => {
      load(key);
    }, [key, load]),
  );

  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const maxMinutes = Math.max(1, ...(report?.daily ?? []).map(d => d.minutes));
  const totalDays = report ? Number(report.to.slice(8, 10)) : 30;
  const dayCells = Array.from({ length: Math.min(totalDays, 31) }, (_, i) => i + 1);
  const byDay = new Map((report?.daily ?? []).map(d => [Number(d.day.slice(8, 10)), d]));

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Header title={t('Oylik natija')} subtitle={t('Oʻzingiz qoldirgan haqiqiy yozuvlar')} />

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.xl }}>
        <Pressable onPress={() => setKey(shiftMonth(key, -1))} hitSlop={10} style={{ padding: space.xs }}>
          <Ionicons name="chevron-back" size={22} color={colors.violet700} />
        </Pressable>
        <Text style={[font.h2, { textTransform: 'capitalize' }]}>{formatMonth(`${key}-01`)}</Text>
        <Pressable
          onPress={() => key < todayKey && setKey(shiftMonth(key, 1))}
          hitSlop={10}
          style={{ padding: space.xs, opacity: key < todayKey ? 1 : 0.25 }}
          disabled={key >= todayKey}
        >
          <Ionicons name="chevron-forward" size={22} color={colors.violet700} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: space.xl, paddingTop: space.md, paddingBottom: 44, gap: space.lg }}
        showsVerticalScrollIndicator={false}
      >
        {!report?.loaded ? (
          <Card>
            <Empty
              text={busy ? t('Hisoblanmoqda…') : t('Maʼlumotni yuklab boʻlmadi — internetni tekshiring.')}
              icon="cloud-offline-outline"
            />
          </Card>
        ) : (
          <>
            <GradientCard>
              <View style={{ flexDirection: 'row', gap: space.lg }}>
                <Stat value={`${report.tasksDone}`} label={t('Bajarilgan vazifa')} />
                <Stat value={`${report.minutes}`} label={t('Daqiqa')} />
                <Stat value={`${report.studyDays}`} label={t('Faol kun')} />
              </View>
            </GradientCard>

            <Card style={{ gap: space.md }}>
              <Text style={font.h3}>{t('Kunlar boʻyicha')}</Text>
              {report.daily.length === 0 ? (
                <Text style={[font.small, { color: colors.muted }]}>
                  {t('Bu oyda hali oʻqish yozuvi yoʻq.')}
                </Text>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 96 }}>
                  {dayCells.map(day => {
                    const cell = byDay.get(day);
                    const h = cell ? Math.max(6, Math.round((cell.minutes / maxMinutes) * 88)) : 3;
                    return (
                      <View
                        key={day}
                        style={{
                          flex: 1,
                          height: h,
                          borderRadius: 3,
                          backgroundColor: cell ? colors.violet600 : 'rgba(124,92,255,0.14)',
                        }}
                      />
                    );
                  })}
                </View>
              )}
              <Text style={font.tiny}>{t('Balandlik — oʻsha kunda bajatilgan daqiqa.')}</Text>
            </Card>

            <View style={{ flexDirection: 'row', gap: space.md }}>
              <Card style={{ flex: 1, gap: 4 }}>
                <Text style={font.h3}>{t('Vazifalar')}</Text>
                <Text style={{ fontSize: 24, fontWeight: '900', color: colors.ink }}>{report.tasksDone}</Text>
                <Delta current={report.tasksDone} previous={report.prevTasksDone} label={t('ta')} />
              </Card>
              <Card style={{ flex: 1, gap: 4 }}>
                <Text style={font.h3}>{t('Daqiqalar')}</Text>
                <Text style={{ fontSize: 24, fontWeight: '900', color: colors.ink }}>{report.minutes}</Text>
                <Delta current={report.minutes} previous={report.prevMinutes} label={t('daq.')} />
              </Card>
            </View>

            <View style={{ flexDirection: 'row', gap: space.md }}>
              <Card style={{ flex: 1, gap: 4 }}>
                <Text style={font.h3}>{t('Tugallangan dars')}</Text>
                <Text style={{ fontSize: 24, fontWeight: '900', color: colors.ink }}>{report.lessonsMarked}</Text>
              </Card>
              <Card style={{ flex: 1, gap: 4 }}>
                <Text style={font.h3}>{t('Eng faol kun')}</Text>
                <Text style={{ fontSize: 19, fontWeight: '900', color: colors.ink, marginTop: 2 }}>
                  {report.bestDay ? formatDayMonth(report.bestDay.day) : '—'}
                </Text>
                {report.bestDay ? <Text style={font.tiny}>{t('{n} daqiqa', { n: report.bestDay.minutes })}</Text> : null}
              </Card>
            </View>

            <Card style={{ gap: space.sm }}>
              <Text style={font.h3}>{t('Bu oydagi yutuqlar')}</Text>
              {report.badges.length === 0 ? (
                <Text style={[font.small, { color: colors.muted }]}>
                  {t('Bu oyda yangi yutuq olinmagan — vazifalar bajarilganda avtomatik sanaladi.')}
                </Text>
              ) : (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                  {report.badges.map(b => (
                    <Pill key={`${b.code}-${b.earnedAt ?? ''}`} label={t(b.title)} tone="ok" />
                  ))}
                </View>
              )}
            </Card>

            <View style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: space.lg, gap: 4 }}>
              <Text style={font.tiny}>
                {t('Raqamlar faqat oʻz yozuvlaringizdan: study_day_stats, lesson_progress, user_achievements.')}
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}
