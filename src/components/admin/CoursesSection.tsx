import { useState } from 'react';
import { BadgeCheck, Download, ExternalLink, RefreshCw, ShieldX, Star, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { tr } from '../../i18n';
import { useT, type TFn } from '../../i18n/hooks';
import { ROUTES } from '../../config/routes';
import {
  countCourseRelations,
  deleteCourse,
  downloadCsv,
  listCourses,
  listReviews,
  listTeacherProfiles,
  moderateCourse,
  removeReview,
  setCourseStatus,
  setTeacherVerified,
  type AdminAccess,
  type AdminCourseRow,
  type ReviewRow,
} from '../../lib/adminApi';
import {
  Badge,
  Button,
  ConfirmPanel,
  DataTable,
  Field,
  fmtDate,
  fmtMoney,
  fmtRating,
  LoadFailed,
  Modal,
  Note,
  Rows,
  SearchBox,
  SectionCard,
  Select,
  shortId,
  TextArea,
  useAction,
  useAdminLoad,
  ACTION_FAILED,
  logFailure,
} from './ui';

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Qoralama' },
  { value: 'published', label: 'Chop etilgan' },
  { value: 'archived', label: 'Arxivlangan' },
];

const MODERATION_OPTIONS = [
  { value: 'unreviewed', label: 'Tekshiruv kutilmoqda' },
  { value: 'approved', label: 'Tasdiqlangan' },
  { value: 'rejected', label: 'Rad etilgan' },
];

// Mutatsiya xatosi interfeysga chiqmaydi: sabab konsolga, koʻrsatiladigan matn ACTION_FAILED.
function act(t: TFn, action: Pick<ReturnType<typeof useAction>, 'setNotice'>, scope: string, task: () => Promise<{ error: string | null }>) {
  return async () => {
    const res = await task();
    if (!res.error) return res;
    logFailure(scope, res.error);
    action.setNotice({ tone: 'error', text: t(ACTION_FAILED) });
    return { error: t(ACTION_FAILED) };
  };
}

function moderationBadge(status: string) {
  if (status === 'approved') return <Badge tone="good">{tr('tasdiqlangan')}</Badge>;
  if (status === 'rejected') return <Badge tone="bad">{tr('rad etilgan')}</Badge>;
  return <Badge tone="warn">{tr('tekshiruv kutilmoqda')}</Badge>;
}

type Decision = { course: AdminCourseRow; decision: 'approve' | 'reject' | 'restore' } | null;

function ModerateModal({ target, onClose, onDone }: { target: NonNullable<Decision>; onClose: () => void; onDone: () => void }) {
  const t = useT();
  const [note, setNote] = useState('');
  const action = useAction();
  const title =
    target.decision === 'approve' ? t('Kursni tasdiqlash') : target.decision === 'reject' ? t('Kursni rad etish') : t('Tekshiruvni qayta ochish');

  return (
    <Modal
      open
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t('Bekor qilish')}
          </Button>
          <Button
            variant={target.decision === 'reject' ? 'danger' : 'primary'}
            busy={action.busy === 'mod'}
            onClick={async () => {
              if (target.decision === 'reject' && !note.trim()) {
                action.setNotice({ tone: 'error', text: t('Rad etish sababi oʻqituvchiga koʻrsatiladi — majburiy.') });
                return;
              }
              const ok = await action.run('mod', act(t, action, 'course.moderate', () => moderateCourse(target.course.id, target.decision, note.trim() || null)),
                target.decision === 'approve' ? t('Kurs tasdiqlandi va chop etildi.') : target.decision === 'reject' ? t('Kurs rad etildi, oʻqituvchiga xabar yuborildi.') : t('Qayta tekshiruvga qoʻyildi.'));
              if (ok) onDone();
            }}
          >
            {t('Yuborish')}
          </Button>
        </>
      }
    >
      {action.notice && <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>}
      <div className="space-y-1">
        <p className="font-display text-base font-bold text-keleshek-ink">{target.course.title}</p>
        <p className="text-sm text-keleshek-muted">
          {target.course.teacher?.full_name || shortId(target.course.teacher_id)} · {t('{n} oʻquvchi', { n: target.course.enrollment_count })} ·{' '}
          {t('{n} modul', { n: target.course.module_count ?? 0 })}
        </p>
      </div>
      {target.course.moderation_note && <Note tone="info">{t('Oldingi izoh:')} {target.course.moderation_note}</Note>}
      <Field label={target.decision === 'reject' ? t('Sabab *') : t('Izoh (ixtiyoriy)')}>
        <TextArea
          value={note}
          onChange={setNote}
          rows={3}
          placeholder={
            target.decision === 'approve'
              ? t('Masalan: sarlavha va rasmlar talablarga javob beradi')
              : target.decision === 'reject'
              ? t('Masalan: dars videosi yuklanmagan, tavsifda narx koʻrsatilmagan')
              : t('Masalan: yangi tahrirdan keyin qayta koʻrib chiqilsin')
          }
        />
      </Field>
      <Note tone="info">
        {t('Tasdiqlanganda kurs nashr qilinadi, rad etishda arxivga oʻtadi — ikkalasi ham tarixga yoziladi.')}
      </Note>
    </Modal>
  );
}

function DeleteCourseModal({ course, onClose, onDone }: { course: AdminCourseRow; onClose: () => void; onDone: () => void }) {
  const t = useT();
  const relations = useAdminLoad(async () => ({ data: await countCourseRelations(course.id), error: null }), [course.id]);
  const action = useAction();
  return (
    <ConfirmPanel
      title={t('Kursni oʻchirish')}
      description={t('“{title}” butunlay oʻchadi. Quyidagi bogʻliq yozuvlar ham ketadi — bu amalni qaytarib boʻlmaydi.', { title: course.title })}
      confirmLabel={t('Oʻchirish')}
      word={shortId(course.id)}
      busy={action.busy === 'del'}
      onCancel={onClose}
      onConfirm={async () => {
        const ok = await action.run('del', () => deleteCourse(course.id), t('Kurs oʻchirildi.'));
        if (ok) onDone();
      }}
    >
      {relations.loading ? (
        <Rows count={2} />
      ) : relations.data ? (
        <div className="flex flex-wrap gap-2">
          <Badge tone="neutral">{t('{n} modul', { n: relations.data.modules })}</Badge>
          <Badge tone="neutral">{t('{n} dars', { n: relations.data.lessons })}</Badge>
          <Badge tone="bad">{t('{n} qaydnomalar', { n: relations.data.enrollments })}</Badge>
          <Badge tone="warn">{t('{n} sharh', { n: relations.data.reviews })}</Badge>
        </div>
      ) : (
        <LoadFailed what={t('Bogʻliqliklar')} />
      )}
    </ConfirmPanel>
  );
}

export function CoursesSection({ access }: { access: AdminAccess }) {
  const t = useT();
  const [status, setStatus] = useState('');
  const [moderation, setModeration] = useState('');
  const [q, setQ] = useState('');
  const [target, setTarget] = useState<Decision>(null);
  const [deleting, setDeleting] = useState<AdminCourseRow | null>(null);
  const action = useAction();
  const list = useAdminLoad(() => listCourses({ status: status || undefined, moderation: moderation || undefined }), [status, moderation]);

  const rows = (list.data ?? []).filter(c => {
    const n = q.trim().toLowerCase();
    return !n || c.title.toLowerCase().includes(n) || (c.teacher?.full_name ?? '').toLowerCase().includes(n);
  });

  return (
    <div className="space-y-5">
      {action.notice && <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>}

      <SectionCard
        title={t('Kurslar')}
        description={t('Bozor katalogi — narx, holat va moderatsiya. Kurs mazmuni (modul/dars/videolar) oʻqituvchi panelida tahrirlanadi.')}
        actions={
          <>
            <Button size="sm" variant="ghost" icon={RefreshCw} onClick={list.reload} busy={list.loading || list.reloading}>
              {t('Yangilash')}
            </Button>
            <Button
              size="sm"
              variant="soft"
              icon={Download}
              disabled={!access.can.export || !rows.length}
              onClick={() =>
                downloadCsv(
                  'keleshek-courses.csv',
                  rows.map(c => ({
                    id: c.id,
                    nom: c.title,
                    oqituvchi: c.teacher?.full_name ?? '',
                    toifa: c.category ?? '',
                    narx: c.price,
                    bepul: c.is_free,
                    holat: c.status,
                    moderatsiya: c.moderation_status,
                    qaydnomalar: c.enrollment_count,
                    reyting: c.rating,
                    yaratilgan: c.created_at,
                  }))
                )
              }
            >
              CSV
            </Button>
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <SearchBox value={q} onChange={setQ} placeholder={t('Nomi yoki oʻqituvchi')} />
          <Select className="w-44" value={status} onChange={setStatus} placeholder={t('Holat — barchasi')} options={STATUS_OPTIONS.map(o => ({ value: o.value, label: t(o.label) }))} />
          <Select
            className="w-52"
            value={moderation}
            onChange={setModeration}
            placeholder={t('Moderatsiya — barchasi')}
            options={MODERATION_OPTIONS.map(o => ({ value: o.value, label: t(o.label) }))}
          />
        </div>

        {list.loading ? (
          <Rows count={5} />
        ) : list.error ? (
          <LoadFailed what={t('Kurslar')} />
        ) : (
          <DataTable
            rows={rows}
            keyOf={c => c.id}
            empty={t('Kurs topilmadi.')}
            columns={[
              {
                key: 'title',
                label: t('Kurs'),
                render: c => (
                  <div className="min-w-[220px]">
                    <p className="font-semibold text-keleshek-ink">{c.title}</p>
                    <p className="text-xs text-keleshek-muted">
                      {c.teacher?.full_name || shortId(c.teacher_id)} · {c.category || t('toifalanmagan')}
                    </p>
                  </div>
                ),
              },
              { key: 'price', label: t('Narx'), render: c => <span className="whitespace-nowrap tabular-nums">{c.is_free ? <Badge tone="good">{t('bepul')}</Badge> : fmtMoney(c.price)}</span> },
              {
                key: 'status',
                label: t('Holat'),
                render: c => (
                  <Select
                    className="w-40"
                    value={c.status}
                    disabled={!access.can.moderate_course}
                    options={STATUS_OPTIONS.map(o => ({ value: o.value, label: t(o.label) }))}
                    onChange={async v => {
                      const ok = await action.run(`st:${c.id}`, () => setCourseStatus(c.id, v as 'draft' | 'published' | 'archived'), t('Holat yangilandi.'));
                      if (ok) list.reload();
                    }}
                  />
                ),
              },
              {
                key: 'mod',
                label: t('Moderatsiya'),
                render: c => (
                  <div className="space-y-1">
                    {moderationBadge(c.moderation_status)}
                    {c.moderation_note && <p className="max-w-[200px] text-xs text-keleshek-muted">{c.moderation_note}</p>}
                  </div>
                ),
              },
              { key: 'students', label: t('Oʻquvchilar'), render: c => <span className="tabular-nums">{c.enrollment_count}</span> },
              {
                key: 'rating',
                label: t('Reyting'),
                render: c => (
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Star size={13} className="text-amber-500" />
                    {fmtRating(c.rating, c.review_count)}
                  </span>
                ),
              },
              { key: 'created', label: t('Yaratilgan'), render: c => <span className="whitespace-nowrap text-xs text-keleshek-muted">{fmtDate(c.created_at)}</span> },
              {
                key: 'actions',
                label: '',
                className: 'text-right',
                render: c => (
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    {c.moderation_status !== 'approved' && (
                      <Button size="sm" variant="primary" icon={BadgeCheck} disabled={!access.can.moderate_course} onClick={() => setTarget({ course: c, decision: 'approve' })}>
                        {t('Tasdiq')}
                      </Button>
                    )}
                    {c.moderation_status !== 'rejected' ? (
                      <Button size="sm" variant="danger" icon={ShieldX} disabled={!access.can.moderate_course} onClick={() => setTarget({ course: c, decision: 'reject' })}>
                        {t('Rad')}
                      </Button>
                    ) : (
                      <Button size="sm" variant="soft" disabled={!access.can.moderate_course} onClick={() => setTarget({ course: c, decision: 'restore' })}>
                        {t('Qayta koʻrish')}
                      </Button>
                    )}
                    <Link to={`${ROUTES.courses}/${c.id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-keleshek-purple-dark hover:underline">
                      {t('Ochish')}
                      <ExternalLink size={12} />
                    </Link>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={Trash2}
                      disabled={!access.isSuper}
                      title={access.isSuper ? undefined : t('Kursni butunlay oʻchirish faqat super admin huquqi')}
                      onClick={() => setDeleting(c)}
                    >
                      {t('Oʻchirish')}
                    </Button>
                  </div>
                ),
              },
            ]}
          />
        )}
      </SectionCard>

      {target && <ModerateModal target={target} onClose={() => setTarget(null)} onDone={() => { setTarget(null); list.reload(); }} />}
      {deleting && <DeleteCourseModal course={deleting} onClose={() => setDeleting(null)} onDone={() => { setDeleting(null); list.reload(); }} />}
    </div>
  );
}

// ------------------------------------------------------ kontent moderatsiyasi
export function ContentSection({ access }: { access: AdminAccess }) {
  const t = useT();
  const queue = useAdminLoad(() => listCourses({ status: 'published', moderation: 'unreviewed' }), []);
  const teachers = useAdminLoad(() => listTeacherProfiles({ verified: false }), []);
  const reviews = useAdminLoad(() => listReviews({ limit: 30 }), []);
  const [target, setTarget] = useState<Decision>(null);
  const [review, setReview] = useState<ReviewRow | null>(null);
  const [reason, setReason] = useState('');
  const action = useAction();

  // `admin_set_teacher_verified` kasbiy profili boʻlmagan hisobda xatoga uchraydi,
  // shuuning uchun navbatda faqat profili bor nomzodlar turadi.
  const teacherQueue = (teachers.data ?? []).filter(p => p.has_profile);

  return (
    <div className="space-y-5">
      {action.notice && <Note tone={action.notice.tone === 'good' ? 'good' : 'error'}>{action.notice.text}</Note>}

      <SectionCard
        title={t('Chop etilgan kurslar navbati')}
        description={t('Oʻqituvchi «chop etish» tugmasini bosganda kurs shu yerga tushadi. Tasdiqlanmagan kurs katalogda koʻrinmaydi.')}
        actions={
          <Button size="sm" variant="ghost" icon={RefreshCw} onClick={queue.reload} busy={queue.loading || queue.reloading}>
            {t('Yangilash')}
          </Button>
        }
      >
        {queue.loading ? (
          <Rows count={3} />
        ) : queue.error ? (
          <LoadFailed what={t('Kurslar')} />
        ) : (queue.data ?? []).length ? (
          <ul className="space-y-3">
            {(queue.data ?? []).map(c => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-keleshek-border bg-keleshek-surface p-4">
                <div className="min-w-[240px]">
                  <p className="font-semibold text-keleshek-ink">{c.title}</p>
                  <p className="text-xs text-keleshek-muted">
                    {c.teacher?.full_name || shortId(c.teacher_id)} · {t('{n} modul', { n: c.module_count ?? 0 })} · {t('{n} oʻquvchi', { n: c.enrollment_count })} ·{' '}
                    {fmtDate(c.published_at ?? c.created_at)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" icon={BadgeCheck} disabled={!access.can.moderate_course} onClick={() => setTarget({ course: c, decision: 'approve' })}>
                    {t('Tasdiqlash')}
                  </Button>
                  <Button size="sm" variant="danger" icon={ShieldX} disabled={!access.can.moderate_course} onClick={() => setTarget({ course: c, decision: 'reject' })}>
                    {t('Rad etish')}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Note tone="good">{t('Navbat boʻsh — tekshiruvni kutayotgan kurs yoʻq.')}</Note>
        )}
      </SectionCard>

      <SectionCard title={t('Tasdiqlanmagan oʻqituvchilar')} description={t('Yangi oʻqituvchi soʻrovlari — hujjatlarini koʻrib chiqing. Tasdiqlanganda foydalanuvchiga bildirishnoma ketadi.')}>
        {teachers.loading ? (
          <Rows count={3} />
        ) : teacherQueue.length ? (
          <ul className="space-y-3">
            {teacherQueue.map(prof => (
              <li key={prof.user_id} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-keleshek-border bg-keleshek-surface p-4">
                <div className="min-w-[240px]">
                  <p className="font-semibold text-keleshek-ink">{prof.profile?.full_name || shortId(prof.user_id)}</p>
                  <p className="text-xs text-keleshek-muted">
                    {prof.position || t('lavozimsiz')} · {prof.university || '—'} · {t('{n} yil', { n: prof.experience_years ?? 0 })} ·{' '}
                    {prof.profile?.is_active ? t('faol') : t('bloklangan')}
                  </p>
                </div>
                <Button
                  size="sm"
                  icon={BadgeCheck}
                  disabled={!access.can.moderate_course}
                  busy={action.busy === `tv:${prof.user_id}`}
                  onClick={() =>
                    void action.run(`tv:${prof.user_id}`, () => setTeacherVerified(prof.user_id, true, null), t('Oʻqituvchi tasdiqlandi.'))
                  }
                >
                  {t('Tasdiqlash')}
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <Note tone="good">{t('Barcha profillar tasdiqlangan.')}</Note>
        )}
      </SectionCard>

      <SectionCard
        title={t('Soʻnggi sharhlar')}
        description={t('Haqiqatzimi yoki spam — shubhali sharhni oʻchirsangiz kurs reytingi qaytadan hisoblanadi.')}
        actions={
          <Button size="sm" variant="ghost" icon={RefreshCw} onClick={reviews.reload} busy={reviews.loading || reviews.reloading}>
            {t('Yangilash')}
          </Button>
        }
      >
        {reviews.loading ? (
          <Rows count={3} />
        ) : (reviews.data ?? []).length ? (
          <DataTable
            rows={reviews.data ?? []}
            keyOf={r => r.id}
            columns={[
              {
                key: 'course',
                label: t('Kurs'),
                render: r => (
                  <div className="min-w-[180px]">
                    <p className="font-semibold text-keleshek-ink">{r.course?.title ?? shortId(r.course_id)}</p>
                    <p className="text-xs text-keleshek-muted">{r.user?.full_name ?? shortId(r.user_id)}</p>
                  </div>
                ),
              },
              { key: 'rating', label: t('Baho'), render: r => <Badge tone={r.rating >= 4 ? 'good' : r.rating <= 2 ? 'bad' : 'warn'}>{r.rating}/5</Badge> },
              { key: 'text', label: t('Matn'), render: r => <span className="line-clamp-2 max-w-[420px] text-keleshek-muted">{r.review_text || '—'}</span> },
              { key: 'at', label: t('Sana'), render: r => <span className="whitespace-nowrap text-xs text-keleshek-muted">{fmtDate(r.created_at)}</span> },
              {
                key: 'actions',
                label: '',
                className: 'text-right',
                render: r => (
                  <Button size="sm" variant="danger" icon={Trash2} disabled={!access.can.review_moderate} onClick={() => { setReview(r); setReason(''); }}>
                    {t('Oʻchirish')}
                  </Button>
                ),
              },
            ]}
          />
        ) : (
          <p className="text-sm text-keleshek-muted">{t('Hali sharh yozilmagan.')}</p>
        )}
      </SectionCard>

      {target && <ModerateModal target={target} onClose={() => setTarget(null)} onDone={() => { setTarget(null); queue.reload(); }} />}

      {review && (
        <ConfirmPanel
          title={t('Sharhni oʻchirish')}
          description={t('{user} — “{text}” Sharh oʻchirilgach kurs reytingi va soni qayta hisoblanadi.', {
            user: review.user?.full_name ?? t('Foydalanuvchi'),
            text: `${review.review_text?.slice(0, 90) ?? ''}${(review.review_text?.length ?? 0) > 90 ? '…' : ''}`,
          })}
          confirmLabel={t('Oʻchirish')}
          busy={action.busy === 'rmrev'}
          onCancel={() => setReview(null)}
          onConfirm={async () => {
            if (!reason.trim()) {
              action.setNotice({ tone: 'error', text: t('Sabab yozing — jurnalga tushadi.') });
              return;
            }
            const ok = await action.run('rmrev', () => removeReview(review.id, reason.trim()), t('Sharh oʻchirildi, reyting yangilandi.'));
            if (ok) {
              setReview(null);
              reviews.reload();
              queue.reload();
            }
          }}
        >
          <Field label={t('Sabab *')}>
            <TextArea value={reason} onChange={setReason} rows={2} placeholder={t('Masalan: reklamaviy matn / haqiqiy tajribaga oid emas')} />
          </Field>
        </ConfirmPanel>
      )}
    </div>
  );
}
