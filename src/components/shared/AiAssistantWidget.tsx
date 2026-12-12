/**
 * Suzuvchi AI yordamchi — «pet» uslubidagi robot.
 *
 * Robot ekranning istalgan joyiga sudrab qo'yiladi (pozitsiya brauzerda
 * saqlanadi), sal qiyshayib tebranadi va har 12 sekundda ekran bo'ylab yangi
 * nuqtaga sekin suzib boradi. Panel ochilmaganida u oldindan yozilgan
 * (statik) salom va savollarni
 * har 10 sekundda bir ko'rsatadi — bu xabarlar serverga so'rov yubormaydi,
 * shuning uchun AI limitini sarflamaydi.
 *
 * Chat qismi AI Mentor sahifasi bilan bitta suhbatni (useMentorStore)
 * bo'lishadi. Halollik: yuborish haqiqiy so'rovg'a bog'liq — backend ulanmagan
 * bo'lsa panel buni yashirmaydi; «Yozmoqda» indikatori faqat so'rov amalda
 * bo'lganda yonadi.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, Bot, Send, Sparkles, X } from 'lucide-react';
import { useT } from '../../i18n/hooks';
import { isSupabaseConfigured } from '../../lib/supabase';
import { mentorGreeting, useMentorStore } from '../../stores/mentorStore';

const TEASER_KEY = 'keleshek:ai-assistant-bubble:v1';
const POS_KEY = 'keleshek:ai-assistant-pos:v2';

/** Statik tavsiyalar — katalogda 4 tilga ham tarjimasi bor (engine.ts). */
const CHIPS = [
  'Kasb testi qancha vaqt oladi?',
  "Testga tayyorgarlik ko'rish uchun nima qilay?",
  "Qaysi fanlar mening kelajagimga ko'proq kerak bo'ladi?",
];

/**
 * Robotning «o'rgatilgan» xabarlari — faqat matn, AI so'rovi emas.
 * Har 10 sekundda keyingisi ko'rsatiladi va ro'yxat doira bo'lib davom etadi.
 */
const SCRIPTED = [
  'Salom! Men AI man',
  'Bugungi rejalarimiz qanday?',
  'Kasb testini birga boshlaymizmi?',
  "Mos universitetlarni tekshirib ko'raylikmi?",
  "Test natijangizni birga o'qib chiqaylikmi?",
  "Sizga mos kurs bormi — tekshirib ko'raymi?",
  "Imtihonga qaysi fanlardan tayyorlanasiz?",
  "Savolingiz bo'lsa, menga bosing",
];

const SCRIPT_INTERVAL_MS = 10_000;
const EDGE = 8;

/** Uchib yurish: har 12 sekundda yangi nuqta, 10 sekundda sekin boradi. */
const ROAM_STEP_MS = 12_000;
const ROAM_GLIDE_S = 10;
const ROAM_BAND = 90;

type RobotPhase = 'greeting' | 'thinking' | 'speaking' | 'idle';

const ROBOT_PHASES: RobotPhase[] = ['greeting', 'thinking', 'speaking', 'idle'];

function robotImage(phase: RobotPhase): string {
  return `${import.meta.env.BASE_URL}mentor/${phase}.png`;
}

function petSize(): number {
  return window.innerWidth >= 640 ? 192 : 160;
}

function clampPos(x: number, y: number, size: number) {
  const maxX = Math.max(EDGE, window.innerWidth - size - EDGE);
  const maxY = Math.max(EDGE, window.innerHeight - size - EDGE);
  return { x: Math.min(Math.max(EDGE, x), maxX), y: Math.min(Math.max(EDGE, y), maxY) };
}

function loadPos(size: number) {
  try {
    const raw = localStorage.getItem(POS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as { x?: unknown; y?: unknown };
      if (typeof p.x === 'number' && typeof p.y === 'number') return clampPos(p.x, p.y, size);
    }
  } catch {
    /* localStorage yopiq buzilgan JSON — standart joyga qaytamiz */
  }
  return clampPos(window.innerWidth - size - 16, window.innerHeight - size - 24, size);
}

export default function AiAssistantWidget() {
  const t = useT();
  const reduced = useReducedMotion();
  const { messages, sending, status, notice, remaining, storage, hydrated, hydrate, send, dismissNotice } =
    useMentorStore();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const [size, setSize] = useState(petSize);
  const [pos, setPos] = useState(() => loadPos(petSize()));
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  const drag = useRef<{ dx: number; dy: number; moved: boolean } | null>(null);
  const clickGuard = useRef(false);

  // `pos` — foydalanuvchi qo'ygan joy; `roam` — shu nuqta atrofidagi uchish
  // siljishi (transform orqali, shuning uchun sudrash aniq ishlaydi).
  const [roam, setRoam] = useState({ x: 0, y: 0 });
  const [glide, setGlide] = useState(false);
  const posRef = useRef(pos);
  const roamRef = useRef(roam);
  useEffect(() => {
    posRef.current = pos;
    roamRef.current = roam;
  }, [pos, roam]);

  const [bubbleOn, setBubbleOn] = useState(() => {
    try {
      return localStorage.getItem(TEASER_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [scriptIdx, setScriptIdx] = useState(0);

  const blocked = !isSupabaseConfigured;

  const [robotPhase, setRobotPhase] = useState<RobotPhase>('greeting');
  const lastMessage = messages[messages.length - 1];
  const poseTimer = useRef<number | null>(null);

  /** Pozani bir zumga ko'rsatadi, so'ng kutish holatiga qaytadi (qotib qolmaydi). */
  const flashPose = useCallback((phase: RobotPhase, ms: number) => {
    setRobotPhase(phase);
    if (poseTimer.current) window.clearTimeout(poseTimer.current);
    poseTimer.current = window.setTimeout(() => setRobotPhase('idle'), ms);
  }, []);

  useEffect(
    () => () => {
      if (poseTimer.current) window.clearTimeout(poseTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (sending) {
      if (poseTimer.current) window.clearTimeout(poseTimer.current);
      setRobotPhase('thinking');
      return;
    }
    if (messages.length === 0) {
      flashPose('greeting', 3000);
      return;
    }
    // Javob chiqqach robot 3,5 s «gapiradi», so‘ngra kutish holatiga o‘tadi.
    if (lastMessage?.role === 'assistant') {
      flashPose('speaking', 3500);
      return;
    }
    setRobotPhase('idle');
  }, [sending, lastMessage, messages.length, flashPose]);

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

  // Oyna o'lchami o'zgarsa robotni ko'rinadigan hudud ichida ushlab turamiz.
  useEffect(() => {
    const onResize = () => {
      const nextSize = petSize();
      setSize(nextSize);
      setVp({ w: window.innerWidth, h: window.innerHeight });
      setGlide(false);
      setRoam({ x: 0, y: 0 });
      setPos(p => clampPos(p.x + roamRef.current.x, p.y + roamRef.current.y, nextSize));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // «O'rgatilgan» xabarlar: panel yopiq bo'lganda har 10 sekundda keyingi matn
  // va shu paytda robot qo'lini ko'tarib salom beradi, so'ng tushiradi.
  useEffect(() => {
    if (open || !bubbleOn) return;
    const timer = window.setInterval(() => {
      setScriptIdx(i => (i + 1) % SCRIPTED.length);
      flashPose('greeting', 2600);
    }, SCRIPT_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [open, bubbleOn, flashPose]);

  // Ekranning bir chekkasidan ikkinchisiga sekin uchib yuradi — panel ochiq
  // paytda va sudrayotganda to'xtaydi. Harakat `prefers-reduced-motion`da o'chadi.
  useEffect(() => {
    if (reduced || open) return;
    const timer = window.setInterval(() => {
      if (drag.current) return;
      const p = posRef.current;
      const s = petSize();
      const minX = EDGE - p.x;
      const maxX = window.innerWidth - s - EDGE - p.x;
      const up = Math.min(ROAM_BAND, Math.max(0, p.y - EDGE));
      const down = Math.min(ROAM_BAND, Math.max(0, window.innerHeight - s - EDGE - p.y));
      setGlide(true);
      setRoam({
        x: Math.round(minX + Math.random() * Math.max(0, maxX - minX)),
        y: Math.round(Math.random() * (up + down) - up),
      });
    }, ROAM_STEP_MS);
    return () => window.clearInterval(timer);
  }, [reduced, open]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      // Panel ochilganda uchish to'xtaydi: joriy ko'rinadigan joyga qotamiz.
      const start = clampPos(pos.x + roam.x, pos.y + roam.y, size);
      setGlide(false);
      setRoam({ x: 0, y: 0 });
      setPos(start);
      if (!hydrated) void hydrate();
    } else {
      // Panel yopilganda ko‘tarilgan qo‘ shu holatda qotib qolmasin.
      setRobotPhase('idle');
    }
  };

  const dismissBubble = () => {
    setBubbleOn(false);
    try {
      localStorage.setItem(TEASER_KEY, '1');
    } catch {
      /* localStorage yopiq — pufakcha shu sessiyada yopiladi */
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    // Uchish siljishini asosiy joyga qo'shamiz — shunda robot qo'l ostida
    // ko'rinadigan joyidan siljiydi.
    const start = clampPos(posRef.current.x + roam.x, posRef.current.y + roam.y, size);
    setGlide(false);
    setRoam({ x: 0, y: 0 });
    setPos(start);
    drag.current = { dx: e.clientX - start.x, dy: e.clientY - start.y, moved: false };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const next = clampPos(e.clientX - d.dx, e.clientY - d.dy, size);
    if (Math.hypot(next.x - pos.x, next.y - pos.y) > 2) d.moved = true;
    setPos(next);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (d.moved) {
      clickGuard.current = true;
      try {
        localStorage.setItem(POS_KEY, JSON.stringify(pos));
      } catch {
        /* saqlanmasa ham joriy sessiyada joylashuv esda qoladi */
      }
    }
  };

  const onClick = () => {
    if (clickGuard.current) {
      clickGuard.current = false;
      return;
    }
    toggle();
  };

  // Klaviatura bilan ham ko'chirish mumkin (Shift — tezroq).
  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const step = e.shiftKey ? 40 : 16;
    const delta: Record<string, [number, number]> = {
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
    };
    const d = delta[e.key];
    if (!d) return;
    e.preventDefault();
    const start = clampPos(pos.x + roam.x, pos.y + roam.y, size);
    setGlide(false);
    setRoam({ x: 0, y: 0 });
    const next = clampPos(start.x + d[0], start.y + d[1], size);
    setPos(next);
    try {
      localStorage.setItem(POS_KEY, JSON.stringify(next));
    } catch {
      /* yopiq localStorage */
    }
  };

  const submit = (text: string) => {
    const value = text.trim();
    if (!value || sending) return;
    setDraft('');
    void send(value);
  };

  // Panel va pufakcha robotning joylashuviga qarab yuqoriga/pastga va
  // o'ngga/chapga joylashadi — ochiq oynada chekkadan chiqmasligi uchun.
  const panelH = Math.min(560, vp.h - 136);
  const visualX = pos.x + roam.x;
  const spaceAbove = pos.y + roam.y - 12;
  const spaceBelow = vp.h - (pos.y + roam.y + size) - 12;
  const side = spaceAbove >= panelH ? 'above' : spaceBelow >= panelH ? 'below' : spaceAbove >= spaceBelow ? 'above' : 'below';
  const alignRight = visualX + size / 2 >= vp.w / 2;

  const anchorStyle = (gap: number): React.CSSProperties => ({
    ...(side === 'above' ? { bottom: size + gap } : { top: size + gap }),
    ...(alignRight ? { right: 0 } : { left: 0 }),
  });

  // Robot katta, shuning uchun pufakcha yuqoriga sig'masa pastga chiqadi.
  const bubbleStyle: React.CSSProperties = {
    ...(spaceAbove < 96 && spaceBelow > 96 ? { top: size + 6 } : { bottom: size + 10 }),
    ...(alignRight ? { right: 0 } : { left: 0 }),
  };

  return (
    <motion.div
      className="pointer-events-none fixed z-40"
      style={{ left: pos.x, top: pos.y, width: size, height: size }}
      initial={false}
      animate={{ x: roam.x, y: roam.y }}
      transition={glide ? { duration: ROAM_GLIDE_S, ease: 'easeInOut' } : { duration: 0 }}
    >
      {/* «O'rgatilgan» savollar pufakchasi — AI so'rovi emas, statik matn */}
      <AnimatePresence>
        {bubbleOn && !open && (
          <motion.div
            key={`bubble-${scriptIdx}`}
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ duration: 0.25 }}
            style={bubbleStyle}
            className="absolute flex max-w-[min(460px,calc(100vw-2rem))] items-start gap-2 rounded-[28px] border border-keleshek-border bg-white/95 px-5 py-4 text-[15px] leading-relaxed text-keleshek-ink shadow-depth-lg sm:text-base"
          >
            <p className="flex-1">{t(SCRIPTED[scriptIdx])}</p>
            <button
              type="button"
              onClick={dismissBubble}
              aria-label={t('Yopish')}
              className="-mr-1.5 mt-1 shrink-0 rounded-xl p-1 text-keleshek-muted transition hover:bg-keleshek-surface hover:text-keleshek-ink"
            >
              <X size={16} />
            </button>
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
            style={anchorStyle(12)}
            className="pointer-events-auto absolute flex h-[min(560px,calc(100dvh-8.5rem))] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-4xl border border-keleshek-border bg-white/95 shadow-depth-lg backdrop-blur-xl"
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

      {/* «Pet» robot — sudraladigan; tinch holatda sekin qiyshayib uchadi.
          Bosish panelni ochadi, sudrish joyini almashtiradi. */}
      <motion.button
        type="button"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClick={onClick}
        onKeyDown={onKeyDown}
        aria-label={open ? t('AI yordamchini yopish') : t('AI yordamchini ochish')}
        aria-expanded={open}
        style={{ touchAction: 'none' }}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        className="pointer-events-auto relative h-full w-full cursor-grab active:cursor-grabbing"
      >
        <motion.span
          className="absolute inset-0 block"
          animate={
            reduced
              ? { y: 0, x: 0, rotate: -3 }
              : { y: [0, -9, -3, -10, 0], x: [0, 6, -5, 4, 0], rotate: [-3, 3, -6, 1, -3] }
          }
          transition={reduced ? { duration: 0.2 } : { duration: 5.4, repeat: Infinity, ease: 'easeInOut' }}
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
        </motion.span>
      </motion.button>
    </motion.div>
  );
}
