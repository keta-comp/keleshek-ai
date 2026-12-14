import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuthStore, passwordStrength } from '../stores/authStore';
import { ROUTES } from '../config/routes';
import { MIN_PASSWORD_LENGTH } from '../config/env';
import { useT } from '../i18n/hooks';

const fieldCls =
  'w-full rounded-2xl border border-keleshek-border bg-white px-4 py-3 pl-11 text-sm text-keleshek-ink outline-none transition-all placeholder:text-keleshek-muted/70 focus:border-keleshek-purple focus:ring-4 focus:ring-keleshek-purple/10';

type Stage = 'checking' | 'ready' | 'saving' | 'done' | 'invalid';

export default function ResetPassword() {
  const t = useT();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, completePasswordReset } = useAuthStore();
  const [stage, setStage] = useState<Stage>('checking');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const strength = passwordStrength(password);

  // Havoladagi `code` (PKCE) yoki `#access_token` sessiyasini qabul qilish.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const code = searchParams.get('code');
      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (cancelled) return;
        if (exchangeError) {
          // `error` ko'rsatilganda `t()` bilan tarjima qilinadi — shu yerda kalit saqlanadi.
          setError('Havola yaroqsiz yoki muddati tugagan.');
          setStage('invalid');
          return;
        }
      }
      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      setStage(data.session ? 'ready' : 'invalid');
    })();
    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  useEffect(() => {
    if (user && stage === 'invalid') setStage('ready');
  }, [user, stage]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < MIN_PASSWORD_LENGTH) return setError('Yangi parol kamida 8 ta belgidan iborat bo‘lishi kerak');
    if (password !== repeat) return setError('Parollar mos kelmadi');
    setStage('saving');
    const { error: err } = await completePasswordReset(password);
    if (err) {
      setError(err);
      setStage('ready');
      return;
    }
    setStage('done');
    setTimeout(() => navigate(ROUTES.dashboard), 1500);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-keleshek-surface px-4 py-12">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2.5">
          <img src="/images/logo.png" alt="Keleshek AI" className="h-10 w-10 object-contain" />
          <span className="font-display text-xl font-extrabold text-keleshek-ink">
            Keleshek<span className="text-keleshek-purple-dark">AI</span>
          </span>
        </Link>

        <div className="rounded-4xl border border-keleshek-border bg-white p-7 shadow-depth-sm">
          {stage === 'checking' && (
            <div className="flex flex-col items-center py-8 text-center">
              <Loader2 size={28} className="animate-spin text-keleshek-purple" />
              <p className="mt-3 text-sm text-keleshek-muted">{t('Havola tekshirilmoqda...')}</p>
            </div>
          )}

          {stage === 'invalid' && (
            <div className="text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-500">
                <AlertCircle size={26} />
              </span>
              <h1 className="mt-4 font-display text-xl font-extrabold text-keleshek-ink">
                {t('Havola ishlamayapti')}
              </h1>
              <p className="mt-2 text-sm text-keleshek-muted">
                {t(
                  error ??
                    'Tiklash havolasi muddati tugagan yoki allaqachon ishlatilgan. Kirish sahifasidan qaytadan so‘rov yuboring.',
                )}
              </p>
              <Link
                to={`${ROUTES.auth}?mode=recover`}
                className="btn-primary mt-6 flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold text-white"
              >
                {t('Qaytadan havola olish')}
                <ArrowRight size={16} />
              </Link>
            </div>
          )}

          {stage === 'done' && (
            <div className="py-6 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-500">
                <CheckCircle2 size={26} />
              </span>
              <h1 className="mt-4 font-display text-xl font-extrabold text-keleshek-ink">
                {t('Parol yangilandi')}
              </h1>
              <p className="mt-2 text-sm text-keleshek-muted">{t('Panele o‘tkazilmoqda...')}</p>
            </div>
          )}

          {(stage === 'ready' || stage === 'saving') && (
            <>
              <div className="flex items-center gap-2 text-keleshek-purple-dark">
                <ShieldCheck size={18} />
                <span className="text-xs font-semibold uppercase tracking-wide">{t('Parolni tiklash')}</span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-extrabold text-keleshek-ink">
                {t("Yangi parol o‘rnating")}
              </h1>
              <p className="mt-1 text-sm text-keleshek-muted">
                {t('Hisobingiz tasdiqlandi. Endi yangi parolni kiriting.')}
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-keleshek-ink" htmlFor="new-password">
                    {t('Yangi parol')}
                  </label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-keleshek-muted" />
                    <input
                      id="new-password"
                      type={show ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder={t('Kamida 6 ta belgi')}
                      className={fieldCls}
                    />
                    <button
                      type="button"
                      onClick={() => setShow(v => !v)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-keleshek-muted hover:text-keleshek-ink"
                    >
                      {show ? t('Yashirish') : t('Ko‘rish')}
                    </button>
                  </div>
                  {password && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex h-1.5 flex-1 gap-1">
                        {[0, 1, 2, 3].map(i => (
                          <span
                            key={i}
                            className={`flex-1 rounded-full ${
                              i < strength.score
                                ? strength.score >= 3
                                  ? 'bg-emerald-500'
                                  : strength.score === 2
                                    ? 'bg-amber-400'
                                    : 'bg-red-400'
                                : 'bg-keleshek-border'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-keleshek-muted">{t(strength.label)}</span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-keleshek-ink" htmlFor="repeat-password">
                    {t('Parolni takrorlang')}
                  </label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-keleshek-muted" />
                    <input
                      id="repeat-password"
                      type={show ? 'text' : 'password'}
                      required
                      value={repeat}
                      onChange={e => setRepeat(e.target.value)}
                      placeholder={t('Qayta kiriting')}
                      className={fieldCls}
                    />
                  </div>
                </div>

                {error && (
                  <div className="flex items-center gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    <AlertCircle size={15} className="shrink-0" />
                    {t(error)}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={stage === 'saving'}
                  className="btn-primary flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {stage === 'saving' ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> {t('Saqlanmoqda...')}
                    </>
                  ) : (
                    <>
                      {t('Parolni saqlash')}
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </form>
            </>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-keleshek-muted">
          {t('Havolangiz ishlamadi mi?')}{' '}
          <Link to={`${ROUTES.auth}?mode=recover`} className="font-semibold text-keleshek-purple-dark hover:underline">
            {t("Qaytadan so‘rov yuborish")}
          </Link>
        </p>
      </div>
    </div>
  );
}
