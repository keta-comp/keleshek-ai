import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { RIASEC_DOMAINS, type DomainCode } from '@/data/assessmentBank';
import { formatDateTime, useLocale, useT } from '@/i18n';
import { Card, Empty, Header, Loading, Pill, PrimaryButton, Progress } from '~/components/ui';
import type { ScoringResult } from '@/lib/assessmentScoring';
import {
  buildReportContext,
  loadReportSource,
  loadStoredReport,
  requestReport,
  saveReport,
  type StoredReport,
} from '~/lib/report';
import { useSession } from '~/lib/session';
import { clay, clayCard, colors, font, radius, space } from '~/lib/theme';

const DOMAIN_ORDER: DomainCode[] = ['R', 'I', 'A', 'S', 'E', 'C'];

/**
 * AI karyera hisoboti — vebdagi `/ai-tahlil` sahifasining mobil nusxasi.
 * Ma'lumot faqat haqiqiy manbalardan: test dvigateli ballari, `assessment_answers`
 * javoblari va `ai_career_reports` yozuvi. Model javob bermasa «AI» deyilmaydi.
 */
export default function ReportScreen() {
  const t = useT();
  const locale = useLocale();
  const userId = useSession(state => state.user?.id ?? null);
  const [scoring, setScoring] = useState<ScoringResult | null>(null);
  const [report, setReport] = useState<StoredReport | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    const [source, stored] = await Promise.all([loadReportSource(userId), loadStoredReport(userId)]);
    setScoring(source?.scoring ?? null);
    setReport(stored);
    setLoading(false);
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (loading) return <Loading label={t('Hisobot yuklanmoqda…')} />;

  if (!userId) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <Header title={t('Kasb tahlili hisoboti')} onBack={() => router.back()} />
        <Card style={{ margin: space.xl }}>
          <Empty text={t('AI bilan suhbatlashish uchun tizimga kiring.')} icon="lock-closed-outline" />
          <PrimaryButton label={t('Kirish')} onPress={() => router.push('/kirish')} />
        </Card>
      </View>
    );
  }

  const top = scoring?.careers?.[0] ?? null;
  const answered = scoring?.answeredCount ?? 0;
  const total = scoring?.totalQuestions ?? 0;
  const pct = Math.round((scoring?.completeness ?? 0) * 100);

  const refresh = async () => {
    setBusy(true);
    setNotice(null);
    const source = await loadReportSource(userId);
    if (!source || !source.scoring.careers.length) {
      setNotice(t('Hisobot uchun testni yakunlang — hozircha {answered}/{total} savolga javob berdingiz.', {
        answered: source?.scoring.answeredCount ?? 0,
        total: source?.scoring.totalQuestions ?? 0,
      }));
      setBusy(false);
      return;
    }
    const ctx = buildReportContext(source.scoring, source.answers, source.bank);
    if (!ctx.hasResult) {
      setNotice(t('Testning {pct}% i tugadi — quyidagilar taxmin, natija emas', { pct }));
    }
    const res = await requestReport(ctx);
    if (res.report) {
      const outcome = await saveReport({ userId, res });
      if (outcome.report) setReport(outcome.report);
      if (outcome.status === 'save_failed') setNotice(t('Hisobot tayyor, lekin saqlanmadi — qayta urinib ko‘ring.'));
      else if (outcome.degraded) setNotice(t('Tahlil javoblaringiz asosida tuzildi.'));
    } else {
      setNotice(res.message ?? t('AI hisobot qaytarmadi.'));
    }
    setBusy(false);
  };

  const fromAi = report?.generated_by && report.generated_by !== 'rules';

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Header title={t('Kasb tahlili hisoboti')} onBack={() => router.back()} />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: 44, gap: space.lg }}
        showsVerticalScrollIndicator={false}
      >
        {!scoring || !top ? (
          <Card style={{ gap: space.md }}>
            <Empty text={t('Hali kasb testi natijasi yo‘q.')} icon="document-text-outline" />
            <PrimaryButton label={t('Kasb testini boshlash')} onPress={() => router.push('/test')} />
          </Card>
        ) : (
          <>
            <View style={[clayCard, { padding: space.lg, gap: space.md }]}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.md }}>
                <Text
                  style={{
                    fontSize: 44,
                    fontWeight: '900',
                    color: colors.ink,
                    lineHeight: 50,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {top.score}%
                </Text>
                <View style={{ flex: 1, paddingBottom: 8 }}>
                  <Text style={font.tiny}>{t('moslik')}</Text>
                  <Text style={[font.h3, { fontSize: 16 }]}>{t(top.name)}</Text>
                </View>
              </View>
              <Progress value={top.score} track={colors.canvasAlt} fill={colors.violet600} height={7} />
              <Text style={font.small}>{t('{answered}/{total} savolga javob berdingiz', { answered, total })}</Text>
              {pct < 80 ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  <Ionicons name="alert-circle-outline" size={15} color={colors.warn} />
                  <Text style={[font.small, { flex: 1, color: colors.warn }]}>
                    {t('Testning {pct}% i tugadi — quyidagilar taxmin, natija emas', { pct })}
                  </Text>
                </View>
              ) : null}
            </View>

            <Card style={{ gap: space.md }}>
              <Text style={font.h3}>{t('RIASEC profilingiz')}</Text>
              {DOMAIN_ORDER.map(code => (
                <View key={code} style={{ gap: 4 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={font.tiny}>
                      {code} · {t(RIASEC_DOMAINS[code]?.nameUz ?? code)}
                    </Text>
                    <Text style={[font.tiny, { fontVariant: ['tabular-nums'] }]}>
                      {Math.round(scoring.domainScores[code] ?? 0)}
                    </Text>
                  </View>
                  <Progress
                    value={scoring.domainScores[code] ?? 0}
                    track={colors.canvasAlt}
                    fill={colors.violet600}
                    height={6}
                  />
                </View>
              ))}
              {scoring.strengths.length ? (
                <View style={{ gap: 6 }}>
                  <Text style={font.tiny}>{t('Kuchli tomonlaringiz')}</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                    {scoring.strengths.slice(0, 4).map(s => (
                      <Pill key={s} label={t(s)} tone="neutral" />
                    ))}
                  </View>
                </View>
              ) : null}
            </Card>

            <View style={[clayCard, { padding: space.lg, gap: space.md }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <Ionicons
                  name={fromAi ? 'sparkles-outline' : 'list-outline'}
                  size={17}
                  color={colors.violet600}
                />
                <Text style={font.h3}>
                  {fromAi ? t('AI hisoboti') : t('Javoblaringiz asosidagi qoidali tahlil')}
                </Text>
              </View>

              {!report ? (
                <Text style={[font.small, { color: colors.muted }]}>
                  {t('Hali AI hisoboti yaratilmagan. «AI hisobotini olish» tugmasi orqali oling.')}
                </Text>
              ) : (
                <View style={{ gap: space.md }}>
                  <Text style={[font.h3, { fontSize: 16 }]}>
                    {report.personality_type || t('Tip aniqlanmagan')}
                  </Text>
                  {report.personality_summary ? (
                    <Text style={[font.body, { fontSize: 14, lineHeight: 22 }]}>{report.personality_summary}</Text>
                  ) : null}
                  {report.learning_style ? (
                    <Text style={font.small}>{t('O‘rganish usuli: {style}', { style: report.learning_style })}</Text>
                  ) : null}
                  {(report.soft_skills ?? []).length ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                      {(report.soft_skills ?? []).map(s => (
                        <Pill key={s} label={s} tone="neutral" />
                      ))}
                    </View>
                  ) : null}

                  {(report.strengths ?? []).length ? (
                    <View style={{ gap: 5 }}>
                      <Text style={font.tiny}>{t('Kuchli tomonlaringiz')}</Text>
                      {report.strengths!.slice(0, 5).map(s => (
                        <Text key={s} style={[font.small, { color: colors.ink }]}>· {s}</Text>
                      ))}
                    </View>
                  ) : null}

                  {(report.weaknesses ?? []).length ? (
                    <View style={{ gap: 5 }}>
                      <Text style={font.tiny}>{t('Rivojlanish nuqtalari')}</Text>
                      {report.weaknesses!.slice(0, 5).map(s => (
                        <Text key={s} style={[font.small, { color: colors.ink }]}>· {s}</Text>
                      ))}
                    </View>
                  ) : null}

                  {(report.career_recommendations ?? []).length ? (
                    <View style={{ gap: space.sm }}>
                      <Text style={font.tiny}>{t("Keyingi yo'nalishlar")}</Text>
                      {report.career_recommendations!.slice(0, 4).map(c => (
                        <View
                          key={c.career}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: space.md,
                            borderRadius: radius.md,
                            backgroundColor: colors.canvasAlt,
                            padding: space.md,
                            boxShadow: clay.chip,
                          }}
                        >
                          <View style={{ flex: 1, gap: 2 }}>
                            <Text style={[font.small, { fontWeight: '800' }]}>{c.career}</Text>
                            {c.explanation ? (
                              <Text style={[font.tiny, { color: colors.muted }]}>{c.explanation}</Text>
                            ) : null}
                          </View>
                          <Text style={[font.h3, { color: colors.violet700, fontVariant: ['tabular-nums'] }]}>
                            {Math.round(c.match_score)}%
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : null}

                  {(report.recommended_universities ?? []).length ? (
                    <View style={{ gap: 5 }}>
                      <Text style={font.tiny}>{t('Tavsiya etilgan OTMlar')}</Text>
                      {report.recommended_universities!.slice(0, 5).map(u => (
                        <Text key={u.name} style={[font.small, { color: colors.ink }]}>
                          · {u.name}
                          {u.match_reason ? ` — ${u.match_reason}` : ''}
                        </Text>
                      ))}
                    </View>
                  ) : null}

                  {(report.recommended_subjects ?? []).length ? (
                    <Text style={font.small}>
                      {t('Tavsiya etilgan fanlar: {subjects}', { subjects: (report.recommended_subjects ?? []).join(', ') })}
                    </Text>
                  ) : null}

                  {(report.recommended_exams ?? []).length ? (
                    <View style={{ gap: 4 }}>
                      {report.recommended_exams!.map(e => (
                        <Text key={e.name} style={[font.small, { color: colors.ink }]}>
                          {e.name}
                          {e.score_required ? ` — ${e.score_required}` : ''}
                        </Text>
                      ))}
                    </View>
                  ) : null}

                  <Text style={[font.tiny, { color: colors.faint }]}>
                    {t('Hisobot yaratilgan: {date}', { date: formatDateTime(report.generated_at, locale) })}
                  </Text>
                </View>
              )}

              <PrimaryButton
                label={busy ? t('Yangilanmoqda...') : report ? t('AI hisobotni yangilash') : t('AI hisobotini olish')}
                loading={busy}
                onPress={() => void refresh()}
              />
            </View>

            {notice ? (
              <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
                <Ionicons name="alert-circle-outline" size={16} color={colors.warn} style={{ marginTop: 2 }} />
                <Text style={[font.small, { flex: 1, color: colors.warn }]}>{notice}</Text>
              </View>
            ) : null}

            <Card style={{ gap: space.md }}>
              <Text style={font.h3}>{t('Xulosa haqiqiy rejaga aylansin')}</Text>
              <Text style={font.small}>{t("Mentor bilan muhokama qiling yoki yo'l xaritasidagi bosqichlarni ko'ring.")}</Text>
              <PrimaryButton tone="ghost" label={t('Mentor bilan')} onPress={() => router.push('/mentor')} />
              <PrimaryButton label={t("Yo'l xaritasiga o'tish")} onPress={() => router.push('/roadmap')} />
            </Card>
          </>
        )}
      </ScrollView>
    </View>
  );
}
