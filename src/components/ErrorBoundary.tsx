import { Component, type ErrorInfo, type ReactNode } from 'react';
import { tr } from '../i18n';
import { ErrorState } from './shared/StateViews';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Render xatosi butun ilovani oqartib tashlamasligi uchun: React 18
 * commit bosqichidagi istisnolarni hech qanday hook usholamaydi, faqat
 * klass chegarasi usholadi. Xabar matni foydalanuvchi tilida, texnik
 * tafsilotlar esa konsolda qoladi.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Sahifada kutilmagan xato:', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    // Hook ishlamaydi (klass komponenti) — `tr()` render paytida o'qiladi.
    return (
      <div className="min-h-screen bg-keleshek-surface px-4 py-16">
        <div className="mx-auto max-w-xl">
          <ErrorState
            title={tr('Sahifani ochib bo‘lmadi')}
            description={tr(
              'Ilova bu joyda xatoga uchradi. Qayta urining; xato takrorlansa, brauzer konsolidagi yozuvni admin panel xodimiga ko‘rsating — maʼlumotlaringiz o‘chmaydi.',
            )}
            onRetry={() => window.location.reload()}
          />
        </div>
      </div>
    );
  }
}
