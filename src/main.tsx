import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import ErrorBoundary from './components/ErrorBoundary';
import { installGlobalErrorCapture } from './lib/diagnostics';
import { initLocale } from './i18n';
import './index.css';

installGlobalErrorCapture();

/* Birinchi kadr tanlangan tilda chizilishi uchun katalog bo'lagi yetib
   kelguncha kutamiz. `uz` — katalogi yo'q, shuning uchun uzatmaydi;
   bo'lak yuklanmasa ham render to'xtab qolmaydi. */
void (async () => {
  try {
    await initLocale();
  } finally {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </StrictMode>
    );
  }
})();
