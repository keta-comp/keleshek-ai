/**
 * Brauzer xatolarini yozib borish.
 *
 * Tashqi monitoring xizmati (Sentry va h.k.) ishlatilmaydi: yozuv shu
 * qurilmaning `localStorage`ida turadi va serverga faqat foydalanuvchi
 * o'zi «yuborish» tugmasini bossa ketadi. Shu sabab matlda hech qanday
 * token yoki to'liq URL yo'q — faqat `pathname` saqlanadi (Telegram qaytish
 * hash'i token tashiydi, `location.hash`ni yozmaymiz).
 */
const STORE_KEY = 'keleshek:diagnostics:v1';
const CAP = 5;
const MESSAGE_LIMIT = 240;
const DIGEST_LIMIT = 1800;

export type DiagSource = 'render' | 'window' | 'promise';

export interface DiagEntry {
  at: string;
  path: string;
  source: DiagSource;
  message: string;
}

function clean(message: string): string {
  return message.replace(/\s+/g, ' ').trim().slice(0, MESSAGE_LIMIT);
}

function describe(error: unknown): string {
  if (error instanceof Error && error.message) return clean(error.message);
  if (typeof error === 'string' && error.trim()) return clean(error);
  try {
    const text = String(error);
    return text && text !== '[object Object]' ? clean(text) : "Noma'lum xato";
  } catch {
    return "Noma'lum xato";
  }
}

/** `location.search` va `location.hash` ataylab olinmaydi. */
function currentPath(): string {
  try {
    return window.location.pathname.slice(0, 120);
  } catch {
    return '';
  }
}

function read(): DiagEntry[] {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (e): e is DiagEntry =>
          !!e && typeof e.at === 'string' && typeof e.message === 'string' && typeof e.source === 'string'
      )
      .slice(-CAP);
  } catch {
    return [];
  }
}

export function recordError(source: DiagSource, error: unknown): DiagEntry | null {
  const message = describe(error);
  if (!message) return null;
  const entry: DiagEntry = { at: new Date().toISOString(), path: currentPath(), source, message };
  const next = read();
  // Bir xil xato qayta-qayta ( StrictMode / re-render ) yozilmasin.
  const last = next[next.length - 1];
  if (last && last.message === entry.message && last.path === entry.path && last.source === entry.source) {
    next[next.length - 1] = entry;
  } else {
    next.push(entry);
  }
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(next.slice(-CAP)));
  } catch {
    /* localStorage to'lgan yoki yopiq bo'lsa — yozuv shu sessiyada qoladi */
  }
  return entry;
}

export function recentErrors(): DiagEntry[] {
  return read();
}

const SOURCE_LABEL: Record<DiagSource, string> = {
  render: 'sahifa renderi',
  window: 'brauzer xatosi',
  promise: 'async xato',
};

function shortUA(): string {
  try {
    return navigator.userAgent.slice(0, 90);
  } catch {
    return '';
  }
}

/**
 * Murojaat qutisiga yuboriladigan qisqa, haqiqiy matn. Uzunligi server
 * chegarasidan (2000 belgi) past bo'lishi shart.
 */
export function errorDigest(): string {
  const entries = read();
  const lines: string[] = ['KELESHEK AI — brauzer xatolari'];
  if (!entries.length) lines.push('(yozuv topilmadi)');
  entries.forEach((e, i) => {
    const when = e.at.replace('T', ' ').slice(0, 16);
    lines.push(`${i + 1}) ${when} · ${e.path || '/'} · ${SOURCE_LABEL[e.source] ?? e.source} — ${e.message}`);
  });
  try {
    lines.push(`Til: ${document.documentElement.lang || 'aniq emas'} · Brauzer: ${shortUA()}`);
  } catch {
    /* DOM bo'lmasa — yozuv shunchaki qisqaradi */
  }
  return lines.join('\n').slice(0, DIGEST_LIMIT);
}

let installed = false;

/** Render tashqarisidagi xatolar (async, event handler) ham yozilsin. */
export function installGlobalErrorCapture(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  window.addEventListener('error', event => {
    recordError('window', event.error ?? event.message);
  });
  window.addEventListener('unhandledrejection', event => {
    recordError('promise', event.reason);
  });
}
