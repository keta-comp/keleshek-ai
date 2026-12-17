/**
 * Videoni sizdirish izi — suv belgisidagi kod boʻyicha sessiya egasi.
 *
 * Biz yozib olishni texnik jihatdan toʻsa olmaymiz, shuning uchun chora
 * bloklash emas, ANIQLASH: har bir sessiyaga noyob 6 belgili kod qoʻyiladi
 * (`video-playback`), sizdirilgan fayldan u topilsa — kim, qachon, qaysi
 * dars va qancha koʻrgan shu yerda chiqadi. Kod boʻlmasa — boʻsh, va bu
 * «hech kim sizdirgan» degani emas.
 */
import { useState } from 'react';
import { Fingerprint, Search } from 'lucide-react';
import { useT } from '../../i18n/hooks';
import {
  fetchVideoTrace,
  type AdminAccess,
  type VideoTraceMatch,
  type VideoTraceResult,
} from '../../lib/adminApi';
import { Badge, Button, DataTable, Note, SectionCard, TextInput, fmtDate, fmtNum } from './ui';

export function VideoTraceSection({ access }: { access: AdminAccess }) {
  const t = useT();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<VideoTraceResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    const value = code.trim();
    if (value.length < 3) {
      setError(t('Kod kamida 3 belgi boʻlsin — suv belgisidagi qism.'));
      setResult(null);
      return;
    }
    setBusy(true);
    setError(null);
    const res = await fetchVideoTrace(value);
    setBusy(false);
    if (res.error || !res.data) {
      setError(res.error ?? t('Tekshiruv bajarilmadi — qayta urinib koʻring.'));
      setResult(null);
      return;
    }
    setResult(res.data);
  };

  const columns = [
    { key: 'at', label: t('Sessiya vaqti'), render: (r: VideoTraceMatch) => (r.at ? fmtDate(r.at) : '—') },
    {
      key: 'who',
      label: t('Foydalanuvchi'),
      render: (r: VideoTraceMatch) => (
        <span className="block max-w-[240px] truncate">
          {r.full_name || t('(ism yoʻq)')}
          {r.email && <span className="block text-xs text-keleshek-muted">{r.email}</span>}
        </span>
      ),
    },
    {
      key: 'course',
      label: t('Kurs / dars'),
      render: (r: VideoTraceMatch) => (
        <span className="block max-w-[260px] truncate">
          {r.course_title || '—'}
          {r.lesson_title && <span className="block text-xs text-keleshek-muted">{r.lesson_title}</span>}
        </span>
      ),
    },
    {
      key: 'watched',
      label: t('Koʻrilgan'),
      render: (r: VideoTraceMatch) => `${fmtNum(Number(r.watched_percent ?? 0))}%`,
    },
    {
      key: 'skips',
      label: t('Tez oʻtkazish'),
      render: (r: VideoTraceMatch) =>
        Number(r.skip_events ?? 0) > 0 ? (
          <Badge tone="warn">{t('{count} marta', { count: Number(r.skip_events ?? 0) })}</Badge>
        ) : (
          <Badge tone="good">{t('yoʻq')}</Badge>
        ),
    },
    {
      key: 'mark',
      label: t('Suv belgisi'),
      render: (r: VideoTraceMatch) => (
        <span className="block max-w-[220px] truncate font-mono text-xs text-keleshek-muted">{r.watermark_text || '—'}</span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <SectionCard title={t('Sizdirish izini tekshirish')} description={t('Videodagi suv belgisidagi kodni kiriting — sessiya egasi topiladi.')}>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={e => {
            e.preventDefault();
            void run();
          }}
        >
          <label className="min-w-[220px] flex-1 text-sm">
            <span className="mb-1 block text-xs font-semibold text-keleshek-ink">{t('Kod')}</span>
            <TextInput value={code} onChange={v => setCode(v.toUpperCase())} placeholder="A1B2C3" />
          </label>
          <Button size="sm" icon={Search} onClick={() => void run()} busy={busy} disabled={!access.can.view}>
            {t('Qidirish')}
          </Button>
        </form>

        {error && (
          <Note tone="warn">
            <span className="flex items-start gap-2">
              <Fingerprint size={14} className="mt-0.5 shrink-0" />
              {error}
            </span>
          </Note>
        )}

        {result && result.matches.length === 0 && (
          <Note tone="info">
            {t('Bu kod boʻyicha sessiya topilmadi. Kodni toʻliq kiritganingizni tekshiring — belgi faylga tushmagan boʻlishi ham mumkin.')}
          </Note>
        )}
      </SectionCard>

      {result && result.matches.length > 0 && (
        <SectionCard
          title={t('Kod: {code}', { code: result.code ?? code.toUpperCase() })}
          description={t('{count} ta sessiya topildi (oxirgi 50 tasi).', { count: result.matches.length })}
        >
          <DataTable
            rows={result.matches}
            columns={columns}
            keyOf={(r, i) => `${r.user_id}-${r.at ?? i}`}
            empty={t('Yozuv topilmadi.')}
          />
        </SectionCard>
      )}
    </div>
  );
}
