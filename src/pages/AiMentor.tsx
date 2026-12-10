import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Bot,
  History,
  MessageSquarePlus,
  PlugZap,
  Send,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { ROUTES } from '../config/routes';
import { useT } from '../i18n/hooks';
import { isSupabaseConfigured } from '../lib/supabase';
import { buildContext } from '../lib/aiPayload';
import { useAuthStore } from '../stores/authStore';
import { mentorGreeting, suggestionChips, useMentorStore } from '../stores/mentorStore';
import { useTestStore } from '../stores/testStore';

/** Soat va daqiqa — barcha tillarimizda 24 soatlik format, shuning uchun tarjimasi yo'q. */
function timeLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export default function AiMentor() {
  const t = useT();
  const {
    messages, sending, status, notice, remaining, storage, conversations,
    hydrate, send, startNew, openConversation, dismissNotice, clear,
  } = useMentorStore();
  const [draft, setDraft] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const user = useAuthStore(s => s.user);
  const results = useTestStore(s => s.results);
  const scoring = useTestStore(s => s.scoring);
  const answers = useTestStore(s => s.answers);
  const computeResults = useTestStore(s => s.computeResults);
  const loadLatest = useTestStore(s => s.loadLatest);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void hydrate();
    // Javoblar brauzerda yo'q (test boshqa sessiyada topshirilgan) bo'lsa —
    // serverdagi natijani olamiz, aks holda panel «test yo'q» deb yonadi.
    if (!results && Object.keys(answers).length === 0 && user?.id) void loadLatest(user.id);
    else if (!results) computeResults();
  }, [hydrate, user?.id, results, answers, computeResults, loadLatest]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, sending]);

  const context = useMemo(() => buildContext(results, scoring, answers), [results, scoring, answers]);
  const chips = useMemo(() => suggestionChips(context), [context]);
  const blocked = !user || !isSupabaseConfigured;

  const submit = (text: string) => {
    const value = text.trim();
    if (!value || sending) return;
    setDraft('');
    void send(value);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-keleshek-purple-dark">
            <Sparkles size={14} />
            {t('AI Mentor')}
          </span>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-keleshek-ink">
            {t('Karyera bo‘yicha savol bering')}
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-keleshek-muted">
            {t('Mentor javoblari test natijangiz, RIASEC profilingiz va tanlagan kasblaringiz asosida tuziladi — shuning uchun suhbat umumik emas, sizga tegishli bo‘ladi.')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {conversations.length > 1 && (
            <button
              type="button"
              onClick={() => setShowHistory(v => !v)}
              className="btn-k flex items-center gap-2 rounded-2xl border border-keleshek-border bg-white px-3.5 py-2.5 text-xs font-semibold text-keleshek-ink"
            >
              <History size={14} /> {t('Tarix')}
            </button>
          )}
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => void startNew()}
              className="btn-k flex items-center gap-2 rounded-2xl border border-keleshek-border bg-white px-3.5 py-2.5 text-xs font-semibold text-keleshek-ink"
            >
              <MessageSquarePlus size={14} /> {t('Yangi suhbat')}
            </button>
          )}
        </div>
      </div>

      {blocked && (
        <div className="flex flex-wrap items-center gap-3 rounded-3xl border border-amber-200 bg-amber-50 px-5 py-4">
          <PlugZap size={17} className="text-amber-600" />
          <p className="flex-1 text-sm text-amber-900">
            {!user
              ? t('AI Mentor ishlashi uchun tizimga kiring — so‘rovlar foydalanuvchi JWT’si bilan tekshiriladi.')
              : t('Backend ulanmagan. Suhbat matnini brauzerda saqlaydi, ammo AI javobi kelmaydi.')}
          </p>
          {!user && (
            <Link
              to={`${ROUTES.auth}?redirect=${ROUTES.mentor}`}
              className="btn-k btn-primary rounded-xl px-4 py-2 text-xs font-semibold text-white"
            >
              {t('Kirish')}
            </Link>
          )}
        </div>
      )}

      <AnimatePresence initial={false}>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-start gap-3 rounded-3xl border border-red-100 bg-red-50/70 px-5 py-3.5"
          >
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-red-500" />
            <p className="flex-1 text-sm text-red-800">
              {notice}
              {status === 'rate_limited' && remaining !== null && <> {t('Limit ertaga tiklanadi.')}</>}
            </p>
            <button type="button" onClick={dismissNotice} className="text-xs font-semibold text-red-700 hover:underline">
              {t('Yopish')}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {showHistory && conversations.length > 1 && (
        <div className="glass rounded-4xl bg-white/70 p-3">
          <div className="flex flex-wrap gap-2">
            {conversations.map(c => (
              <button
                key={c.id}
                type="button"
                onClick={() => void openConversation(c.id)}
                className="rounded-full border border-keleshek-border bg-white px-3.5 py-2 text-xs font-medium text-keleshek-ink hover:bg-keleshek-purple-glow"
              >
                {t(c.title)}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
        <div className="clay flex min-h-[520px] flex-col rounded-5xl bg-white">
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-6 sm:px-6" aria-live="polite">
            {messages.length === 0 && (
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-keleshek-purple-glow text-keleshek-purple-dark">
                  <Bot size={17} />
                </span>
                <div className="rounded-3xl rounded-tl-lg bg-keleshek-surface px-4 py-3 text-sm leading-relaxed text-keleshek-ink">
                  {t(mentorGreeting)}
                </div>
              </div>
            )}

            {messages.map(m => (
              <div key={m.id} className={`flex items-start gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${
                    m.role === 'user' ? 'bg-keleshek-purple-dark text-white' : 'bg-keleshek-purple-glow text-keleshek-purple-dark'
                  }`}
                >
                  {m.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                </span>
                <div className={`max-w-[85%] ${m.role === 'user' ? 'text-right' : ''}`}>
                  <div
                    className={`whitespace-pre-wrap rounded-3xl px-4 py-3 text-sm leading-relaxed ${
                      m.error
                        ? 'border border-red-100 bg-red-50/70 text-red-800'
                        : m.role === 'user'
                          ? 'bg-keleshek-purple-dark text-white'
                          : 'bg-keleshek-surface text-keleshek-ink'
                    } rounded-tl-lg`}
                  >
                    {m.error ? m.error : m.content}
                  </div>
                  <p className="mt-1 text-[12.5px] text-keleshek-muted">
                    {timeLabel(m.createdAt)}
                    {m.localOnly && storage === 'local' && <> · {t('faqat shu brauzerda')}</>}
                  </p>
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex items-center gap-3 text-keleshek-muted">
                <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-keleshek-purple-glow text-keleshek-purple-dark">
                  <Bot size={16} />
                </span>
                <span className="flex gap-1">
                  {[0, 1, 2].map(i => (
                    <motion.span
                      key={i}
                      className="h-1.5 w-1.5 rounded-full bg-keleshek-purple"
                      animate={{ opacity: [0.25, 1, 0.25] }}
                      transition={{ duration: 1, repeat: Infinity, delay: i * 0.18 }}
                    />
                  ))}
                </span>
                <span className="text-xs">{t('Mentor yozmoqda…')}</span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={e => {
              e.preventDefault();
              submit(draft);
            }}
            className="border-t border-keleshek-border p-4"
          >
            <div className="flex items-end gap-2">
              <textarea
                value={draft}
                onChange={e => setDraft(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    submit(draft);
                  }
                }}
                rows={2}
                maxLength={1200}
                placeholder={blocked ? t('Yuborish uchun tizimga kiring') : t('Savolingizni yozing… (Enter — yuborish, Shift+Enter — yangi qator)')}
                className="min-h-[52px] flex-1 resize-none rounded-2xl border border-keleshek-border bg-keleshek-surface px-4 py-3 text-sm text-keleshek-ink outline-none placeholder:text-keleshek-muted/70 focus:border-keleshek-purple"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim() || blocked}
                className="btn-primary flex h-[52px] items-center gap-2 rounded-2xl px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Send size={16} />
                {t('Yuborish')}
              </button>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-keleshek-muted">
              <span>
                {remaining !== null
                  ? t('Bugun {n} ta AI so‘rovi qolgan.', { n: remaining })
                  : t('Kunlik limit server tomonida hisoblanadi.')}
                {' · '}
                {storage === 'server' && isSupabaseConfigured ? t('Suhbat serverda saqlanmoqda') : t('Suhbat faqat shu brauzerda saqlanadi')}
              </span>
              {messages.length > 0 && (
                <button type="button" onClick={clear} className="flex items-center gap-1 hover:text-red-600">
                  <Trash2 size={12} /> {t('Tozalash')}
                </button>
              )}
            </div>
          </form>
        </div>

        <aside className="space-y-4">
          <div className="clay rounded-4xl bg-white p-5">
            <h2 className="font-display text-sm font-bold text-keleshek-ink">{t('Mentor nimani biladi')}</h2>
            {context?.hasResult ? (
              <ul className="mt-3 space-y-2 text-xs text-keleshek-muted">
                <li className="rounded-2xl bg-keleshek-surface px-3 py-2">
                  {t('Birinchi yo‘nalish:')}{' '}
                  <span className="font-semibold text-keleshek-ink">{t(context.topCareers[0]?.title ?? '')}</span> (
                  {context.topCareers[0]?.score}%)
                </li>
                <li className="rounded-2xl bg-keleshek-surface px-3 py-2">
                  RIASEC: <span className="font-semibold text-keleshek-ink">{context.report.riasec?.join('–') || '—'}</span>
                </li>
                <li className="rounded-2xl bg-keleshek-surface px-3 py-2">
                  {t('Javob berilgan savollar:')}{' '}
                  <span className="font-semibold text-keleshek-ink">
                    {context.report.answeredCount || context.answers.length}
                    {context.report.totalQuestions ? ` / ${context.report.totalQuestions}` : ''}
                  </span>
                </li>
              </ul>
            ) : (
              <>
                <p className="mt-2 text-xs leading-relaxed text-keleshek-muted">
                  {t('Hali test natijasi yo‘q. Mentor umumiy javob beradi — aniq maslahat uchun avval kasb testini yakunlang.')}
                </p>
                <Link
                  to={ROUTES.test}
                  className="btn-k btn-primary mt-4 flex items-center justify-center rounded-2xl px-4 py-2.5 text-xs font-semibold text-white"
                >
                  {t('Testni boshlash')}
                </Link>
              </>
            )}
          </div>

          <div className="glass rounded-4xl bg-white/70 p-5">
            <h2 className="font-display text-sm font-bold text-keleshek-ink">{t('Bundan boshlang')}</h2>
            <div className="mt-3 space-y-2">
              {chips.map(chip => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => submit(chip)}
                  disabled={sending || blocked}
                  className="w-full rounded-2xl border border-keleshek-border bg-white px-3.5 py-2.5 text-left text-xs leading-relaxed text-keleshek-ink transition hover:bg-keleshek-purple-glow disabled:opacity-50"
                >
                  {t(chip)}
                </button>
              ))}
            </div>
          </div>

          <Link
            to={ROUTES.aiAnalysis}
            className="clay flex items-center justify-between rounded-4xl bg-white p-5 text-sm font-semibold text-keleshek-ink"
          >
            {t('AI tahlil sahifasi')} <Sparkles size={16} className="text-keleshek-purple" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
