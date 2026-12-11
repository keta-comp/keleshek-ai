/**
 * Bosh sahifa uchun suzuvchi AI yordamchi — «pet» uslubidagi yumaloq
 * tugma va ochiladigan chat paneli. AI Mentor sahifasi bilan bitta
 * suhbatni (useMentorStore) bo'lishadi: shu yerda yozilgan savol
 * /ai-mentor sahifasida ham ko'rinadi va aksincha.
 *
 * Halollik: yuborish haqiqiy so'rovg'a bog'liq — backend ulanmagan bo'lsa,
 * panel buni yashirmaydi. Mehmon ham savol berishi mumkin (limit serverda
 * IP bo'yicha); suhbat tarixi mehmon uchun faqat shu brauzerda qoladi.
 * «Yozmoqda» indikatori faqat so'rov amalda bo'lganda yonadi.
 * Panel tepasidagi robot rasmi suhbat holatiga qarab almashadi:
 * salomlashish → o'ylash → gapirish → kutish.
 */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, Bot, Send, Sparkles, X } from 'lucide-react';
import { useT } from '../../i18n/hooks';
import { isSupabaseConfigured } from '../../lib/supabase';
import { mentorGreeting, useMentorStore } from '../../stores/mentorStore';

const TEASER_KEY = 'keleshek:ai-assistant-teaser:v1';

/** Statik tavsiyalar — katalogda 4 tilga ham tarjimasi bor (engine.ts). */
const CHIPS = [
  'Kasb testi qancha vaqt oladi?',
  "Testga tayyorgarlik ko'rish uchun nima qilay?",
  "Qaysi fanlar mening kelajagimga ko'proq kerak bo'ladi?",
];

type RobotPhase = 'greeting' | 'thinking' | 'speaking' | 'idle';

const ROBOT_PHASES: RobotPhase[] = ['greeting', 'thinking', 'speaking', 'idle'];

function robotImage(phase: RobotPhase): string {
  return `${import.meta.env.BASE_URL}mentor/${phase}.png`;
}

export default function AiAssistantWidget() {
  const t = useT();
  const reduced = useReducedMotion();
  const { messages, sending, status, notice, remaining, storage, hydrated, hydrate, send, dismissNotice } =
    useMentorStore();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const [teaser] = useState(() => {
    try {
      return localStorage.getItem(TEASER_KEY) !== '1';
    } catch {
      return true;
    }
  });

  const blocked = !isSupabaseConfigured;

  const [robotPhase, setRobotPhase] = useState<RobotPhase>('greeting');
  const lastMessage = messages[messages.length - 1];

  useEffect(() => {
    if (sending) {
      setRobotPhase('thinking');
      return;
    }
    if (messages.length === 0) {
      setRobotPhase('greeting');
      return;
    }
    // Javob chiqqach robot 3,5 s «gapiradi», so‘ngra kutish holatiga o‘tadi.
    if (lastMessage?.role === 'assistant') {
      setRobotPhase('speaking');
      const timer = setTimeout(() => setRobotPhase('idle'), 3500);
      return () => clearTimeout(timer);
    }
    setRobotPhase('idle');
  }, [sending, lastMessage, messages.length]);

  useEffect(() => {
    if (!open) return;
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [open, messages.length, sending]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      try {
        localStorage.setItem(TEASER_KEY, '1');
      } catch {
        /* yopiq localStorage — teaser shu sessiyada yo'qoladi */
      }
      if (!hydrated) void hydrate();
    }
  };

  const submit = (text: string) => {
    const value = text.trim();
    if (!value || sending) return;
    setDraft('');
    void send(value);
  };

  return (
    <div className="pointer-events-none fixed bottom-5 right-4 z-40 sm:bottom-6 sm:right-6">
      {/* Taklif pufakchasi — bir marta ochilguncha ko'rinadi */}
      <AnimatePresence>
        {teaser && !open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ duration: 0.25 }}
            className="absolute bottom-[74px] right-0 max-w-[230px] rounded-3xl rounded-br-lg border border-keleshek-border bg-white/95 px-3.5 py-2.5 text-xs leading-relaxed text-keleshek-ink shadow-depth-lg sm:bottom-[88px]"
          >
            {t('Savolingiz bormi? Men AI mentorman')}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chat paneli */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            className="pointer-events-auto absolute bottom-[74px] right-0 flex h-[min(560px,calc(100dvh-7.5rem))] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-4xl border border-keleshek-border bg-white/95 shadow-depth-lg backdrop-blur-xl sm:bottom-[88px]"
            role="dialog"
            aria-label={t('AI yordamchi')}
          >
            <div className="flex items-center gap-2.5 border-b border-keleshek-border bg-white/70 px-4 py-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-keleshek-purple-dark text-white">
                <Bot size={17} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-keleshek-ink">{t('AI yordamchi')}</p>
                <p className="flex items-center gap-1 text-[11px] text-keleshek-muted">
                  <Sparkles size={10} className="text-keleshek-purple" /> {t('AI Mentor')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t('AI yordamchini yopish')}
                className="rounded-xl p-1.5 text-keleshek-muted transition hover:bg-keleshek-surface hover:text-keleshek-ink"
              >
                <X size={16} />
              </button>
            </div>

            {/* Robot — suhbat holatiga qarab rasm almashadi (dekorativ) */}
            <div className="relative h-24 shrink-0 sm:h-28" aria-hidden="true">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(139,92,246,0.16),transparent_72%)]" />
              {ROBOT_PHASES.map(p => (
                <img
                  key={p}
                  src={robotImage(p)}
                  alt=""
                  draggable={false}
                  className={`absolute inset-0 m-auto h-full w-auto object-contain [filter:drop-shadow(0_12px_24px_rgba(91,61,245,0.35))] transition-opacity duration-300 ${
                    robotPhase === p ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              ))}
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
              {blocked && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-3">
                  <p className="flex items-start gap-2 text-xs leading-relaxed text-amber-900">
                    <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-600" />
                    {t('Backend ulanmagan. Suhbat matnini brauzerda saqlaydi, ammo AI javobi kelmaydi.')}
                  </p>
                </div>
              )}

              <AnimatePresence initial={false}>
                {notice && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-start gap-2 rounded-2xl border border-red-100 bg-red-50/70 px-3.5 py-2.5"
                  >
                    <AlertTriangle size={13} className="mt-0.5 shrink-0 text-red-500" />
                    <p className="flex-1 text-xs leading-relaxed text-red-800">
                      {notice}
                      {status === 'rate_limited' && remaining !== null && <> {t('Limit ertaga tiklanadi.')}</>}
                    </p>
                    <button
                      type="button"
                      onClick={dismissNotice}
                      className="text-[11px] font-semibold text-red-700 hover:underline"
                    >
                      {t('Yopish')}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {messages.length === 0 && (
                <div className="flex items-start gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-keleshek-purple-glow text-keleshek-purple-dark">
                    <Bot size={13} />
                  </span>
                  <div className="rounded-3xl rounded-tl-lg bg-keleshek-surface px-3.5 py-2.5 text-xs leading-relaxed text-keleshek-ink">
                    {t(mentorGreeting)}
                  </div>
                </div>
              )}

              {messages.map(m => (
                <div key={m.id} className={`flex items-start gap-2.5 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                      m.role === 'user'
                        ? 'bg-keleshek-purple-dark text-white'
                        : 'bg-keleshek-purple-glow text-keleshek-purple-dark'
                    }`}
                  >
                    {m.role === 'user' ? <Sparkles size={12} /> : <Bot size={13} />}
                  </span>
                  <div className={`min-w-0 max-w-[85%] ${m.role === 'user' ? 'text-right' : ''}`}>
                    <div
                      className={`whitespace-pre-wrap rounded-3xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        m.error
                          ? 'border border-red-100 bg-red-50/70 text-red-800'
                          : m.role === 'user'
                            ? 'bg-keleshek-purple-dark text-white'
                            : 'bg-keleshek-surface text-keleshek-ink'
                      } ${m.role === 'user' ? 'rounded-br-lg' : 'rounded-tl-lg'}`}
                    >
                      {m.error ? m.error : m.content}
                    </div>
                    {m.localOnly && storage === 'local' && (
                      <p className="mt-1 text-[10.5px] text-keleshek-muted">{t('faqat shu brauzerda')}</p>
                    )}
                  </div>
                </div>
              ))}

              {sending && (
                <div className="flex items-center gap-2.5 text-keleshek-muted">
                  <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-keleshek-purple-glow text-keleshek-purple-dark">
                    <Bot size={13} />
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
                  <span className="text-[11px]">{t('Mentor yozmoqda…')}</span>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {messages.length === 0 && !blocked && (
              <div className="flex flex-wrap gap-1.5 border-t border-keleshek-border px-4 py-2.5">
                {CHIPS.map(chip => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => submit(chip)}
                    className="rounded-full border border-keleshek-border bg-white px-3 py-1.5 text-[11px] leading-snug text-keleshek-ink transition hover:bg-keleshek-purple-glow"
                  >
                    {t(chip)}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={e => {
                e.preventDefault();
                submit(draft);
              }}
              className="border-t border-keleshek-border px-3.5 py-3"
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
                  placeholder={t('Savolingizni yozing…')}
                  className="min-h-[44px] flex-1 resize-none rounded-2xl border border-keleshek-border bg-keleshek-surface px-3 py-2.5 text-xs text-keleshek-ink outline-none placeholder:text-keleshek-muted/70 focus:border-keleshek-purple"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim() || blocked}
                  aria-label={t('Yuborish')}
                  className="btn-primary flex h-[44px] w-[44px] items-center justify-center rounded-2xl text-white disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Send size={15} />
                </button>
              </div>
              <p className="mt-1.5 text-[10.5px] text-keleshek-muted">
                {remaining !== null
                  ? t('Bugun {n} ta AI so‘rovi qolgan.', { n: remaining })
                  : t('Kunlik limit server tomonida hisoblanadi.')}
              </p>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* «Pet» tugma — Bot belgisi o‘rniga haqiqiy robot rasmi suzadi va
          suhbat holatini ko‘rsatadi (salomlashish/oylash/gapirish/kutish) */}
      <motion.button
        type="button"
        onClick={toggle}
        aria-label={open ? t('AI yordamchini yopish') : t('AI yordamchini ochish')}
        aria-expanded={open}
        animate={reduced ? { y: 0 } : { y: [0, -6, 0] }}
        transition={reduced ? { duration: 0.2 } : { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        className="pointer-events-auto relative ml-auto h-16 w-16 sm:h-[76px] sm:w-[76px]"
      >
        {ROBOT_PHASES.map(p => (
          <img
            key={p}
            src={robotImage(p)}
            alt=""
            draggable={false}
            className={`absolute inset-0 m-auto h-full w-auto max-w-none object-contain [filter:drop-shadow(0_10px_22px_rgba(91,61,245,0.45))] transition-opacity duration-300 ${
              robotPhase === p ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ))}
      </motion.button>
    </div>
  );
}
