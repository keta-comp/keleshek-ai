import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  BookOpen,
  GraduationCap,
  Info,
  Loader2,
  Map,
  Megaphone,
  PlayCircle,
  Receipt,
  Sparkles,
  TrendingUp,
  UserPlus,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  dismiss,
  fetchInbox,
  markAllRead,
  markRead,
  timeAgo,
  type InboxItem,
  type NotificationKind,
} from '../lib/notifications';
import { formatNumber } from '../i18n';
import { useT } from '../i18n/hooks';
import { renderNote } from '../lib/notificationText';

const KIND_ICON: Record<NotificationKind, LucideIcon> = {
  welcome: Sparkles,
  roadmap: Map,
  course: BookOpen,
  lesson: PlayCircle,
  announcement: Megaphone,
  payment: Receipt,
  system: Info,
  test_results: TrendingUp,
  new_mentors: UserPlus,
  university_news: GraduationCap,
};

const KIND_LABEL: Record<NotificationKind, string> = {
  welcome: 'Xush kelibsiz',
  roadmap: 'Yoʻl xaritasi',
  course: 'Kurs',
  lesson: 'Dars',
  announcement: 'Eʼlon',
  payment: "Toʻlov",
  system: 'Tizim',
  test_results: 'Test natijasi',
  new_mentors: 'Yangi mentor',
  university_news: 'Universitet',
};

export default function NotificationBell() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<InboxItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetchInbox();
    setLoading(false);
    setItems(res.items);
    setUnread(res.unread);
    setError(res.error);
  }, []);

  useEffect(() => {
    void load();
  }, [load, location.pathname]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  async function openItem(item: InboxItem) {
    if (!item.is_read) {
      const res = await markRead(item.id);
      if (res.error) setError(res.error);
    }
    setItems(prev => prev.map(i => (i.id === item.id ? { ...i, is_read: true } : i)));
    setUnread(n => Math.max(0, n - (item.is_read ? 0 : 1)));
    setOpen(false);
    if (item.action_url) navigate(item.action_url);
  }

  async function readAll() {
    setBusy(true);
    const res = await markAllRead();
    if (res.error) setError(res.error);
    setItems(prev => prev.map(i => ({ ...i, is_read: true })));
    setUnread(0);
    setBusy(false);
  }

  async function remove(id: string) {
    const target = items.find(i => i.id === id);
    setItems(prev => prev.filter(i => i.id !== id));
    if (target && !target.is_read) setUnread(n => Math.max(0, n - 1));
    const res = await dismiss(id);
    if (res.error) {
      setError(res.error);
      void load();
    }
  }

  const badge = unread > 50 ? '50+' : String(unread);

  return (
    <div className="relative" ref={wrapRef}>
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void load();
        }}
        aria-label={
          unread
            ? t('Bildirishnomalar — {n} ta oʻqilmagan', { n: formatNumber(unread) })
            : t('Bildirishnomalar')
        }
        aria-expanded={open}
        className={`relative flex h-10 w-10 items-center justify-center rounded-xl transition-colors hover:bg-keleshek-purple-glow hover:text-keleshek-purple-dark ${
          open ? 'bg-keleshek-purple-glow text-keleshek-purple-dark' : 'text-keleshek-muted'
        }`}
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-keleshek-purple-dark px-1 text-[12.5px] font-bold text-white ring-2 ring-white">
            {badge}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full z-50 mt-2 max-h-[min(70vh,540px)] w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-3xl border border-keleshek-border bg-white shadow-card"
          >
            <div className="flex items-center justify-between border-b border-keleshek-border px-4 py-3">
              <div>
                <p className="font-display text-sm font-bold text-keleshek-ink">{t('Bildirishnomalar')}</p>
                <p className="text-xs text-keleshek-muted">
                  {loading
                    ? t('Yuklanmoqda...')
                    : unread
                      ? t('{n} ta oʻqilmagan', { n: formatNumber(unread) })
                      : t('Hammasi oʻqilgan')}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {unread > 0 && (
                  <button
                    type="button"
                    onClick={readAll}
                    disabled={busy}
                    className="rounded-xl px-2 py-1 text-xs font-semibold text-keleshek-purple-dark hover:bg-keleshek-purple-glow disabled:opacity-50"
                  >
                    {t('Hammasini oʻqilgan')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={t('Yopish')}
                  className="flex h-7 w-7 items-center justify-center rounded-xl text-keleshek-muted hover:bg-keleshek-purple-glow"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {error && (
              <p className="border-b border-red-100 bg-red-50 px-4 py-2 text-xs font-semibold text-red-600">
                {t(error)}
              </p>
            )}

            <div className="max-h-[calc(min(70vh,540px)-4.25rem)] overflow-y-auto">
              {loading && !items.length ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-keleshek-muted">
                  <Loader2 size={16} className="animate-spin" />
                  {t('Yuklanmoqda...')}
                </div>
              ) : !items.length ? (
                <div className="px-6 py-10 text-center">
                  <Bell size={22} className="mx-auto text-keleshek-muted/60" />
                  <p className="mt-2 text-sm font-semibold text-keleshek-ink">{t('Hozircha xabar yoʻq')}</p>
                  <p className="mt-1 text-xs text-keleshek-muted">
                    {t('Test natijasi, yoʻl xaritasi va yangi darslar shu yerda koʻrinadi.')}
                  </p>
                </div>
              ) : (
                <ul>
                  {items.map(item => {
                    const Icon = KIND_ICON[item.kind] ?? Info;
                    const note = renderNote(item, t);
                    return (
                      <li
                        key={item.id}
                        className={`group relative border-b border-keleshek-border/60 last:border-0 ${
                          item.is_read ? 'bg-white' : 'bg-keleshek-purple-glow/40'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => void openItem(item)}
                          className="flex w-full items-start gap-3 py-3 pl-4 pr-10 text-left"
                        >
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-keleshek-purple-dark shadow-sm">
                            <Icon size={15} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2">
                              <span className="truncate text-sm font-semibold text-keleshek-ink">
                                {note.title}
                              </span>
                              {!item.is_read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-keleshek-purple" />}
                            </span>
                            {note.body && (
                              <span className="mt-0.5 block line-clamp-2 text-xs leading-relaxed text-keleshek-muted">
                                {note.body}
                              </span>
                            )}
                            <span className="mt-1 block text-[12.5px] text-keleshek-muted/80">
                              {t(KIND_LABEL[item.kind] ?? item.kind)} · {timeAgo(item.created_at)}
                            </span>
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void remove(item.id)}
                          aria-label={t('Xabarni oʻchirish')}
                          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg text-keleshek-muted/60 hover:bg-white hover:text-red-600"
                        >
                          <X size={14} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
