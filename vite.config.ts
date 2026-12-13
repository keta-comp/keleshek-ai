import path from 'path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // lokal-stack/cli.mjs banneri shu portni ko'rsatadi — manzil o'zgarsa,
  // README va CLI ham yangilanishi kerak.
  server: { port: 5199, strictPort: true },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
    include: ['react-router-dom', 'framer-motion', 'zustand'],
  },
  /* `manualChunks: { charts: ['recharts'] }` ataylab olib tashlandi: bu yozuv
     recharts bilan birga uning bog'liqlarini (react, react-dom) ham shu bo'lakka
     solib, ularni kirish chunkining STATIK importiga aylantirardi — ya'ni har
     bir sahifa 510 kB`ni modulepreload qilardi. Recharts faqat kechiktirilib
     yuklanadigan yo'llarda (admin panel) kerak: bo'lakni Rollup o'zi ajratadi. */
});
