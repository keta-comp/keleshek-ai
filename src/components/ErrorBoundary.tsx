import { Component, type ErrorInfo, type ReactNode } from 'react';
import ErrorFallback from './ErrorFallback';
import { recordError } from '../lib/diagnostics';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Yangi bundle chiqqanda ochiq qolgan eski sahifa lazy chunk nomini
 * topolmaydi (`Loading chunk failed` / `Failed to fetch dynamically
 * imported module`). Bunday holda foydalanuvchiga xato ko'rsatishning
 * hojati yo'q — bir marta qayta yuklash yangi nomni oladi. Qayta-yuklash
 * siklga aylanmasligi uchun har bir yo'nalish sessiyada faqat bir marta
 * sinanadi.
 */
const CHUNK_ERROR_RE =
  /(dynamically imported module|failed to load module script|loading (?:chunk|css chunk)|error loading dynamically imported module|importing a module script failed)/i;
const RETRY_KEY = 'keleshek-chunk-retry';

function retryOnce(): boolean {
  const key = `${RETRY_KEY}:${window.location.pathname}`;
  try {
    if (sessionStorage.getItem(key)) return false;
    sessionStorage.setItem(key, '1');
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

/**
 * Render xatosi butun ilovani oqartib tashlamasligi uchun: React 18
 * commit bosqichidagi istisnolarni hech qanday hook usholamaydi, faqat
 * klass chegarasi usholadi. Xabar matni foydalanuvchi tilida, texnik
 * tafsilotlar ochiq blokda ko'rsatiladi va shu qurilmada saqlanadi.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (CHUNK_ERROR_RE.test(String(error?.message))) {
      if (retryOnce()) return;
    }
    recordError('render', error);
    console.error('Sahifada kutilmagan xato:', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="min-h-screen bg-keleshek-surface px-4 py-16">
        <div className="mx-auto max-w-xl">
          <ErrorFallback error={this.state.error} />
        </div>
      </div>
    );
  }
}
