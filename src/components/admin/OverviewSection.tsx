import {
  BookOpen,
  BrainCircuit,
  GraduationCap,
  RefreshCw,
  ShieldAlert,
  Users,
  Wallet,
} from 'lucide-react';
import { useT } from '../../i18n/hooks';
import { fetchStats, type AdminStats } from '../../lib/adminApi';
import { Badge, Button, Card, Note, Rows, SectionCard, StatCard, fmtDate, fmtMoney, fmtNum, useAdminLoad } from './ui';

function breakdown(by: Record<string, number>) {
  return Object.entries(by)
    .map(([k, v]) => `${k}: ${v}`)
    .join(' · ');
}

export function OverviewSection({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const t = useT();
  const stats = useAdminLoad<AdminStats>(fetchStats, []);

  if (stats.loading && !stats.data) {
    return (
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-4xl bg-keleshek-purple-glow" />
          ))}
        </div>
        <Rows count={3} />
      </div>
    );
  }
  if (!stats.data) {
    return (
      <Note tone="error">
        {t('Statistika yuklanmadi:') + ' ' + (stats.error ?? t('server javob bermadi'))}
        <span className="mt-2 block">
          <Button size="sm" variant="soft" icon={RefreshCw} onClick={stats.reload}>
            {t('Qayta urinish')}
          </Button>
        </span>
      </Note>
    );
  }

  const s = stats.data;
  const completionRate = s.tests.attempts ? Math.round((s.tests.completed / s.tests.attempts) * 100) : 0;
  const onboardRate = s.users.total ? Math.round((s.onboarding.completed / s.users.total) * 100) : 0;

  return (
    <div className="space-y-5">
      {s.courses.pending_review > 0 && (
        <Note tone="warn">
          <p className="font-semibold">{t('{n} ta kurs tekshiruvni kutmoqda.', { n: s.courses.pending_review })}</p>
          <span className="mt-1 block">
            <Button size="sm" variant="soft" onClick={() => onNavigate('content')}>
              {t('Moderatsiyaga oʻtish')}
            </Button>
          </span>
        </Note>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={t('Hisoblar')}
          value={fmtNum(s.users.total)}
          icon={Users}
          tone={s.users.blocked ? 'warn' : 'default'}
          hint={t('Faol {active} · bloklangan {blocked}', { active: s.users.active, blocked: s.users.blocked })}
          onClick={() => onNavigate('students')}
        />
        <StatCard
          label={t("So'nggi 30 kunda")}
          value={`+${fmtNum(s.users.new_30d)}`}
          icon={GraduationCap}
          hint={t("7 kundagi qo'shimcha: +{n}", { n: s.users.new_7d })}
        />
        <StatCard
          label={t('Onboarding')}
          value={`${onboardRate}%`}
          icon={Users}
          tone={onboardRate >= 60 ? 'good' : 'default'}
          hint={t('Yakunlagan {completed} · jarayonda {progress}', { completed: s.onboarding.completed, progress: s.onboarding.in_progress })}
        />
        <StatCard
          label={t('Rollar')}
          value={fmtNum(Object.values(s.users.by_role).reduce((a, b) => a + b, 0))}
          hint={breakdown(s.users.by_role) || '—'}
        />

        <StatCard
          label={t('Kurslar')}
          value={fmtNum(s.courses.total)}
          icon={BookOpen}
          hint={breakdown(s.courses.by_status) || '—'}
          onClick={() => onNavigate('courses')}
        />
        <StatCard
          label={t('Tekshiruv kutmoqda')}
          value={fmtNum(s.courses.pending_review)}
          icon={ShieldAlert}
          tone={s.courses.pending_review ? 'warn' : 'good'}
          hint={t("Rad etilgan: {rejected} · o'qituvchilar: {teachers}", { rejected: s.courses.rejected, teachers: s.courses.teachers })}
          onClick={() => onNavigate('content')}
        />
        <StatCard
          label={t('Qayd etilishlar')}
          value={fmtNum(s.enrollments.total)}
          icon={BookOpen}
          hint={t("Yakunlangan {completed} · o'rtacha {pct}%", { completed: s.enrollments.completed, pct: s.enrollments.avg_progress })}
        />
        <StatCard
          label={t('Test urinishlari')}
          value={fmtNum(s.tests.attempts)}
          icon={GraduationCap}
          hint={t('Yakunlangan {completed} ({pct}%) · faol savollar {questions}', { completed: s.tests.completed, pct: completionRate, questions: s.tests.active_questions })}
        />

        <StatCard
          label={t('Universitetlar')}
          value={fmtNum(s.catalog.universities)}
          icon={GraduationCap}
          tone={s.catalog.universities_unverified ? 'warn' : 'good'}
          hint={t('Dasturlar {programs} · tasdiqlanmagan {unverified}', { programs: fmtNum(s.catalog.programs), unverified: s.catalog.universities_unverified })}
          onClick={() => onNavigate('universities')}
        />
        <StatCard
          label={t('Kasblar')}
          value={fmtNum(s.catalog.careers)}
          icon={BookOpen}
          tone={s.catalog.careers_unverified ? 'warn' : 'good'}
          hint={t('Tasdiqlanmagan: {n}', { n: s.catalog.careers_unverified })}
          onClick={() => onNavigate('careers')}
        />
        <StatCard
          label={t('Haqiqiy tushum')}
          value={fmtMoney(s.payments.verified_total)}
          icon={Wallet}
          hint={t("Tasdiqlangan {n} ta · test to'lovlar hisobga kirmagan", { n: s.payments.captured_count - s.payments.test_count })}
          onClick={() => onNavigate('payments')}
        />
        <StatCard
          label={t('AI (30 kun)')}
          value={fmtNum(s.ai.calls_30d)}
          icon={BrainCircuit}
          tone={s.ai.errors_30d > s.ai.calls_30d / 4 ? 'warn' : 'default'}
          hint={t("{tokens} token · xato {errors} · limit {limited} · o'rtacha {ms} ms", { tokens: fmtNum(s.ai.tokens_30d), errors: s.ai.errors_30d, limited: s.ai.rate_limited_30d, ms: s.ai.avg_latency_ms })}
          onClick={() => onNavigate('ai')}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <SectionCard
          className="lg:col-span-2"
          title={t('Moliyaviy holat')}
          description={t("Test rejimidagi to'lovlar haqiqiy tushumga qo'shilmaydi — ular alohida sanaladi.")}
          actions={
            <Button size="sm" variant="soft" onClick={() => onNavigate('payments')}>
              {t('Toʻlovlar')}
            </Button>
          }
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="clay-tint rounded-3xl p-4">
              <p className="text-xs font-semibold uppercase text-keleshek-muted">{t('Tasdiqlangan tushum')}</p>
              <p className="mt-2 font-display text-2xl font-extrabold text-keleshek-ink">{fmtMoney(s.payments.verified_total)}</p>
              <p className="mt-1 text-xs text-keleshek-muted">{t("{n} ta to'lov", { n: fmtNum(s.payments.captured_count - s.payments.test_count) })}</p>
            </Card>
            <Card className="clay-tint rounded-3xl p-4">
              <p className="text-xs font-semibold uppercase text-keleshek-muted">{t('Test holatidagi summa')}</p>
              <p className="mt-2 font-display text-2xl font-extrabold text-keleshek-ink">{fmtMoney(s.payments.captured_total - s.payments.verified_total)}</p>
              <p className="mt-1 text-xs text-keleshek-muted">{t('{n} ta test yozuv', { n: s.payments.test_count })}</p>
            </Card>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge tone="info">{t('Jami yozuv: {n}', { n: s.payments.count })}</Badge>
            <Badge tone="warn">{t('Kutilayotgan: {n}', { n: s.payments.pending_count })}</Badge>
            <Badge tone="bad">{t('Qaytarilgan: {n}', { n: s.payments.refunded_count })}</Badge>
          </div>
        </SectionCard>

        <SectionCard title={t('Bildirishnomalar')} description={t("O'qilmagan xabarlar — foydalanuvchilarning real holati.")}>
          <div className="flex items-end gap-3">
            <p className="font-display text-4xl font-extrabold text-keleshek-ink">{fmtNum(s.notifications.unread)}</p>
            <p className="pb-1.5 text-sm text-keleshek-muted">{t('oʻqilmagan / {n} ta', { n: fmtNum(s.notifications.total) })}</p>
          </div>
          <div className="mt-4">
            <Button size="sm" variant="soft" onClick={() => onNavigate('notifications')}>
              {t('Eʼlon yuborish')}
            </Button>
          </div>
        </SectionCard>
      </div>

      <p className="text-xs text-keleshek-muted">
        {t('Raqamlar serverda hisoblandi: {date}. Sahifani yangilash uchun', { date: fmtDate(s.generated_at) })}{' '}
        <button type="button" onClick={stats.reload} className="font-semibold text-keleshek-purple-dark underline">
          {t('qayta yuklang')}
        </button>
        .
      </p>
    </div>
  );
}
